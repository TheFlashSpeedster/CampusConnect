import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, CheckCircle2, Bookmark, ArrowUpRight } from 'lucide-react';
import { useEvents } from '../../context/EventsContext';
import { formatEventTimeRange } from './EventCard';

export function EventDetailModal() {
  const {
    selectedEvent,
    closeEventModal,
    registerEvent,
    cancelRegistration,
    toggleSave,
    savedIds,
    registeredIds,
  } = useEvents();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string; ticketCode?: string } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedEvent) {
      setFeedback(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selectedEvent]);

  // Sync React state when native dialog closes via Esc or backdrop click
  const handleNativeClose = () => {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = '';
    closeEventModal();
  };

  // Fallback light-dismiss for browsers without closedby="any" (Safari)
  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    pressedOutsideRef.current = isOutside(e, dialog);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pressedOutsideRef.current && isOutside(e, dialog)) {
      dialog.close();
    }
    pressedOutsideRef.current = false;
  };

  if (!selectedEvent) {
    return <dialog ref={dialogRef} onClose={handleNativeClose} className="hidden" />;
  }

  const isSaved = savedIds.includes(selectedEvent.id);
  const isRegistered = registeredIds.includes(selectedEvent.id);

  const dateStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(selectedEvent.start_time));

  const timeRange = formatEventTimeRange(selectedEvent.start_time, selectedEvent.end_time);

  const handleRegisterClick = async () => {
    setSubmitting(true);
    try {
      if (isRegistered) {
        const res = await cancelRegistration(selectedEvent.id);
        setFeedback({ ok: true, message: res.message });
      } else {
        const res = await registerEvent(selectedEvent.id);
        setFeedback(res);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as any)}
      aria-labelledby="event-modal-title"
      onClose={handleNativeClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="w-[calc(100%-2rem)] max-w-md rounded-3xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-0 shadow-2xl text-[#111827] dark:text-slate-100 m-auto max-h-[90dvh] overflow-y-auto"
    >
      <div className="p-5 space-y-4">
        {/* Header Row */}
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-bold text-[#111827] dark:text-slate-100">
            Event details
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleSave(selectedEvent.id)}
              aria-label={isSaved ? 'Remove from saved' : 'Save event'}
              className="p-2 rounded-xl text-[#4E1994] dark:text-purple-300 hover:bg-[#F3EEFA] dark:hover:bg-purple-950/50 transition-colors"
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close event details"
              className="p-2 rounded-xl text-[#6B7280] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              autoFocus
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cover Image */}
        <div className="w-full aspect-[16/9] rounded-2xl overflow-hidden bg-[#F3EEFA] dark:bg-slate-800">
          <img
            src={
              selectedEvent.poster_url ||
              'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80'
            }
            alt={selectedEvent.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Category & Title */}
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#4E1994] dark:text-purple-400">
            {selectedEvent.category_name}
          </p>
          <h1
            id="event-modal-title"
            className="text-[22px] font-bold text-[#111827] dark:text-slate-100 leading-tight tracking-tight"
          >
            {selectedEvent.title}
          </h1>
        </div>

        {/* Date, Time & Venue */}
        <div className="space-y-0.5 text-[14px]">
          <p className="font-semibold text-[#111827] dark:text-slate-100">{dateStr}</p>
          <p className="text-[#6B7280] dark:text-slate-400">{timeRange}</p>
          <p className="text-[#6B7280] dark:text-slate-400">
            {selectedEvent.is_online ? 'Online · Campus Live' : selectedEvent.venue_name}
          </p>
        </div>

        {/* Description */}
        <p className="text-[14px] leading-relaxed text-[#6B7280] dark:text-slate-300">
          {selectedEvent.description}
        </p>

        {/* Organiser & Price */}
        <div className="pt-1 space-y-0.5">
          <p className="text-[14px] font-semibold text-[#111827] dark:text-slate-100">
            {selectedEvent.club_name}
          </p>
          <p className="text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
            {selectedEvent.is_free ? 'Free entry' : `₹${selectedEvent.ticket_price} per student`}
          </p>
        </div>

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={handleRegisterClick}
          disabled={submitting}
          className={`w-full h-12 rounded-xl font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 ${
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
          className={`rounded-xl p-3.5 text-[13px] flex items-start gap-2.5 ${
            isRegistered || feedback?.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 border border-emerald-200/70 dark:border-emerald-900'
              : 'bg-[#F8F8FA] dark:bg-slate-800/60 text-[#6B7280] dark:text-slate-400'
          }`}
        >
          {(isRegistered || feedback?.ok) && (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5 flex-1">
            {feedback ? (
              <p className="font-medium">{feedback.message}</p>
            ) : isRegistered ? (
              <p className="font-medium">
                Your seat is confirmed{selectedEvent.ticket_code ? ` · Pass ${selectedEvent.ticket_code}` : ''}.
              </p>
            ) : (
              <p>Save your spot in this campus event.</p>
            )}
          </div>
          <Link
            to={`/events/${selectedEvent.id}`}
            onClick={() => dialogRef.current?.close()}
            className="text-[12px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline flex items-center gap-0.5 flex-shrink-0"
          >
            Full page <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </dialog>
  );
}
