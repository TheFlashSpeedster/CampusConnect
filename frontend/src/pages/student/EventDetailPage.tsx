import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  Bookmark,
  Calendar,
  MapPin,
  Landmark,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { EventItem } from '../../api/types';
import { useEvents } from '../../context/EventsContext';
import { formatEventTimeRange } from '../../components/events/EventCard';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { events, savedIds, registeredIds, toggleSave, registerEvent, cancelRegistration } = useEvents();

  const localMatch = events.find((e) => e.id === id);
  const [event, setEvent] = useState<EventItem | null>(localMatch || null);
  const [loading, setLoading] = useState(!localMatch);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string; ticketCode?: string } | null>(null);

  useEffect(() => {
    if (localMatch) {
      setEvent(localMatch);
      setLoading(false);
    }
    async function loadFromApi() {
      if (!id) return;
      try {
        const res = await apiFetch<EventItem>(`/events/${id}`);
        if (res.data) setEvent(res.data);
      } catch {
        // Keep local fallback match if backend offline
      } finally {
        setLoading(false);
      }
    }
    loadFromApi();
  }, [id, localMatch]);

  if (loading) {
    return (
      <div className="w-full max-w-2xl mx-auto py-12 text-center text-[14px] text-[#6B7280]">
        Loading event details...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="w-full max-w-2xl mx-auto py-12 text-center space-y-3">
        <h1 className="text-[18px] font-bold text-[#111827] dark:text-slate-100">
          Event not found
        </h1>
        <p className="text-[14px] text-[#6B7280] dark:text-slate-400">
          This event may have been removed or moved.
        </p>
        <Link
          to="/explore"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#4E1994] text-white text-[14px] font-semibold"
        >
          Explore events
        </Link>
      </div>
    );
  }

  const isSaved = savedIds.includes(event.id);
  const isRegistered = registeredIds.includes(event.id);

  const dateStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(event.start_time));

  const timeRange = formatEventTimeRange(event.start_time, event.end_time);

  const handleAction = async () => {
    setSubmitting(true);
    try {
      if (isRegistered) {
        const res = await cancelRegistration(event.id);
        setFeedback({ ok: true, message: res.message });
      } else {
        const res = await registerEvent(event.id);
        setFeedback(res);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-2 -ml-2 rounded-xl text-[#111827] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <span className="text-[16px] font-semibold text-[#111827] dark:text-slate-100">
          Event details
        </span>

        <button
          type="button"
          onClick={() => toggleSave(event.id)}
          aria-label={isSaved ? 'Remove from saved' : 'Save event'}
          className="w-10 h-10 rounded-xl bg-[#F3EEFA] dark:bg-purple-950/50 flex items-center justify-center text-[#4E1994] dark:text-purple-300"
        >
          <Bookmark className="w-[18px] h-[18px]" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Hero Image */}
      <div className="w-full aspect-[16/9] rounded-2xl overflow-hidden bg-[#F3EEFA] dark:bg-slate-800">
        <img
          src={
            event.poster_url ||
            'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80'
          }
          alt={event.title}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Category & Title */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#4E1994] dark:text-purple-400">
          {event.category_name} · {event.tags?.[0]?.toUpperCase() || 'EVENT'}
        </p>
        <h1 className="page-title text-[#111827] dark:text-slate-100">{event.title}</h1>
      </div>

      {/* Key Metadata Rows */}
      <div className="space-y-3.5 pt-1">
        <div className="flex items-start gap-3.5">
          <Calendar className="w-5 h-5 text-[#4E1994] dark:text-purple-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[15px] font-medium text-[#111827] dark:text-slate-100">{dateStr}</p>
            <p className="text-[13px] text-[#6B7280] dark:text-slate-400">{timeRange}</p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <MapPin className="w-5 h-5 text-[#4E1994] dark:text-purple-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[15px] font-medium text-[#111827] dark:text-slate-100">
              {event.is_online ? 'Online · Campus Live' : event.venue_name}
            </p>
            <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
              Lovely Professional University
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Landmark className="w-5 h-5 text-[#4E1994] dark:text-purple-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[15px] font-medium text-[#111827] dark:text-slate-100">
              {event.club_name}
            </p>
            <p className="text-[13px] text-[#6B7280] dark:text-slate-400">Organising club</p>
          </div>
        </div>
      </div>

      {/* About */}
      <section className="space-y-1.5 pt-1">
        <h2 className="text-[16px] font-bold text-[#111827] dark:text-slate-100">
          About this event
        </h2>
        <p className="text-[14px] leading-relaxed text-[#6B7280] dark:text-slate-300">
          {event.description}
        </p>
      </section>

      {/* Price & Seats */}
      <div className="flex items-center justify-between pt-2">
        <span className="text-[15px] font-bold text-[#111827] dark:text-slate-100">
          {event.is_free ? 'Free entry' : `₹${event.ticket_price} per student`}
        </span>
        <span className="text-[13px] text-[#6B7280] dark:text-slate-400">
          {event.available_seats} seats left
        </span>
      </div>

      {/* Register CTA */}
      <button
        type="button"
        onClick={handleAction}
        disabled={submitting}
        className={`w-full h-12 rounded-xl font-semibold text-[15px] transition-colors ${
          isRegistered
            ? 'bg-[#F3EEFA] dark:bg-purple-950/60 text-[#4E1994] dark:text-purple-300 hover:bg-[#EDE5F9]'
            : 'bg-[#4E1994] hover:bg-[#3F1378] text-white shadow-sm'
        } disabled:opacity-60`}
      >
        {submitting
          ? 'Updating...'
          : isRegistered
          ? 'Registered · Cancel seat'
          : 'Register for event'}
      </button>

      {/* Confirmation Box */}
      <div
        className={`rounded-xl p-3.5 text-[13px] flex items-center gap-2.5 ${
          isRegistered || feedback?.ok
            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 border border-emerald-200/70 dark:border-emerald-900'
            : 'bg-[#F8F8FA] dark:bg-slate-800/60 text-[#6B7280] dark:text-slate-400'
        }`}
      >
        {(isRegistered || feedback?.ok) && (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
        )}
        <p>
          {feedback
            ? feedback.message
            : isRegistered
            ? `Confirmed! Ticket ${event.ticket_code || 'LPU-PASS'} is saved to your account.`
            : 'A confirmation appears here after registration.'}
        </p>
      </div>
    </div>
  );
}
