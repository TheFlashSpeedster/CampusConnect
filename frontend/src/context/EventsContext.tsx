import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { EventItem } from '../api/types';
import { apiFetch } from '../api/client';
import { REAL_MACBEASE_EVENTS } from '../data/eventsData';
import { useAuth } from './AuthContext';

interface EventsContextType {
  events: EventItem[];
  loading: boolean;
  savedIds: string[];
  registeredIds: string[];
  selectedEvent: EventItem | null;
  openEventModal: (event: EventItem) => void;
  closeEventModal: () => void;
  toggleSave: (eventId: string) => Promise<void>;
  registerEvent: (eventId: string) => Promise<{ ok: boolean; message: string; ticketCode?: string }>;
  cancelRegistration: (eventId: string) => Promise<{ ok: boolean; message: string }>;
  addOrganiserEvent: (newEvent: Omit<EventItem, 'id' | 'slug'>) => Promise<EventItem>;
  refreshEvents: () => Promise<void>;
}

const EventsContext = createContext<EventsContextType | undefined>(undefined);

const SAVED_STORAGE_KEY = 'campusconnect_saved_ids_v2';
const REG_STORAGE_KEY = 'campusconnect_registered_ids_v2';

export function EventsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>(REAL_MACBEASE_EVENTS);
  const [loading, setLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw
        ? JSON.parse(raw)
        : REAL_MACBEASE_EVENTS.filter((e) => e.is_saved).map((e) => e.id);
    } catch {
      return REAL_MACBEASE_EVENTS.filter((e) => e.is_saved).map((e) => e.id);
    }
  });

  const [registeredIds, setRegisteredIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(REG_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(REG_STORAGE_KEY, JSON.stringify(registeredIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [registeredIds]);

  const refreshEvents = useCallback(async () => {
    setLoading(false);
    // Keep real Macbease events as the primary source
    setEvents((prev) => (prev.length > 0 ? prev : REAL_MACBEASE_EVENTS));
  }, []);

  const enrichedEvents = events.map((ev) => ({
    ...ev,
    is_saved: savedIds.includes(ev.id),
    is_registered: registeredIds.includes(ev.id),
  }));

  const openEventModal = (event: EventItem) => {
    setSelectedEvent({
      ...event,
      is_saved: savedIds.includes(event.id),
      is_registered: registeredIds.includes(event.id),
    });
  };

  const closeEventModal = () => setSelectedEvent(null);

  const toggleSave = async (eventId: string) => {
    const currentlySaved = savedIds.includes(eventId);
    const nextSaved = currentlySaved
      ? savedIds.filter((id) => id !== eventId)
      : [...savedIds, eventId];
    setSavedIds(nextSaved);

    if (selectedEvent?.id === eventId) {
      setSelectedEvent((prev) => (prev ? { ...prev, is_saved: !currentlySaved } : null));
    }

    if (user) {
      try {
        await apiFetch(`/events/${eventId}/save`, { method: 'POST' });
      } catch {
        // Keep optimistic state
      }
    }
  };

  const registerEvent = async (eventId: string) => {
    const ticketCode = `LPU-${eventId.slice(-4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const token = localStorage.getItem('campusconnect_jwt');
    const isDemoSession = !token || token === 'demo-jwt-token';
    const isLocalMacbeaseEvent = eventId.startsWith('mb-') || eventId.startsWith('evt-');

    if (user && !isDemoSession && !isLocalMacbeaseEvent) {
      try {
        const res = await apiFetch<any>(`/registrations/${eventId}`, { method: 'POST' });
        const confirmedCode = res.data?.ticket_code || ticketCode;
        setRegisteredIds((prev) => (prev.includes(eventId) ? prev : [...prev, eventId]));
        setEvents((prev) =>
          prev.map((e) =>
            e.id === eventId
              ? {
                  ...e,
                  is_registered: true,
                  registration_status: 'confirmed',
                  available_seats: Math.max(0, e.available_seats - 1),
                  ticket_code: confirmedCode,
                }
              : e
          )
        );
        return {
          ok: true,
          message: res.message || 'Registration confirmed! Your pass is saved.',
          ticketCode: confirmedCode,
        };
      } catch (err: any) {
        // Fall through to local registration if session token expired (401) or event isn't in backend DB (404)
        if (err?.status && err.status !== 401 && err.status !== 404 && err.status >= 400 && err.status < 500) {
          return { ok: false, message: err.message || 'Unable to register for event.' };
        }
      }
    }

    setRegisteredIds((prev) => (prev.includes(eventId) ? prev : [...prev, eventId]));
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              is_registered: true,
              registration_status: 'confirmed',
              available_seats: Math.max(0, e.available_seats - 1),
              ticket_code: ticketCode,
            }
          : e
      )
    );
    if (selectedEvent?.id === eventId) {
      setSelectedEvent((prev) =>
        prev
          ? {
              ...prev,
              is_registered: true,
              registration_status: 'confirmed',
              available_seats: Math.max(0, prev.available_seats - 1),
              ticket_code: ticketCode,
            }
          : null
      );
    }
    return {
      ok: true,
      message: `Registration confirmed! Pass ${ticketCode} added to your campus calendar.`,
      ticketCode,
    };
  };

  const cancelRegistration = async (eventId: string) => {
    if (user) {
      try {
        await apiFetch(`/registrations/${eventId}`, { method: 'DELETE' });
      } catch {
        // Continue optimistic update
      }
    }
    setRegisteredIds((prev) => prev.filter((id) => id !== eventId));
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              is_registered: false,
              registration_status: 'cancelled',
              available_seats: e.available_seats + 1,
            }
          : e
      )
    );
    return { ok: true, message: 'Registration cancelled.' };
  };

  const addOrganiserEvent = async (newEvent: Omit<EventItem, 'id' | 'slug'>) => {
    const id = `evt-${Date.now()}`;
    const slug = newEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created: EventItem = { ...newEvent, id, slug };
    setEvents((prev) => [created, ...prev]);
    return created;
  };

  return (
    <EventsContext.Provider
      value={{
        events: enrichedEvents,
        loading,
        savedIds,
        registeredIds,
        selectedEvent,
        openEventModal,
        closeEventModal,
        toggleSave,
        registerEvent,
        cancelRegistration,
        addOrganiserEvent,
        refreshEvents,
      }}
    >
      {children}
    </EventsContext.Provider>
  );
}

export function useEvents() {
  const ctx = useContext(EventsContext);
  if (!ctx) throw new Error('useEvents must be used within an EventsProvider');
  return ctx;
}
