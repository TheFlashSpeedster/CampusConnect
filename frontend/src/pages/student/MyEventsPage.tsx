import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useEvents } from '../../context/EventsContext';
import { EventCard } from '../../components/events/EventCard';

export function MyEventsPage() {
  const { events, savedIds, toggleSave, openEventModal } = useEvents();

  const savedEvents = useMemo(
    () => events.filter((ev) => savedIds.includes(ev.id)),
    [events, savedIds]
  );

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-8">
      {/* Header */}
      <header className="pt-1">
        <h1 className="page-title text-[#111827] dark:text-slate-100">Saved events</h1>
        <p className="text-[14px] text-[#6B7280] dark:text-slate-400 mt-1">
          Your shortlist for a better campus week.
        </p>
      </header>

      {/* Count */}
      <p className="text-[15px] font-bold text-[#111827] dark:text-slate-100">
        {savedEvents.length} saved {savedEvents.length === 1 ? 'event' : 'events'}
      </p>

      {/* Saved List */}
      {savedEvents.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
            No saved events yet
          </p>
          <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
            Tap the bookmark icon on any event to keep it close for later.
          </p>
          <Link
            to="/explore"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#4E1994] text-white text-[14px] font-semibold hover:bg-[#3F1378] transition-colors"
          >
            Explore events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {savedEvents.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              isSaved={true}
              onToggleSave={toggleSave}
              onSelect={openEventModal}
              showRemoveLink={true}
            />
          ))}
        </div>
      )}

      {/* Bottom Tip Callout */}
      <div className="rounded-2xl bg-[#F3EEFA] dark:bg-purple-950/40 p-4 space-y-0.5">
        <p className="text-[14px] font-bold text-[#4E1994] dark:text-purple-300">
          Keep your next plan close.
        </p>
        <p className="text-[13px] text-[#5B21B6]/90 dark:text-purple-300/80">
          Tap an event for details or remove it here.
        </p>
      </div>
    </div>
  );
}
