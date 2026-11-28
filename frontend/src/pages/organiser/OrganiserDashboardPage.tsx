import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, ChevronDown } from 'lucide-react';
import { useEvents } from '../../context/EventsContext';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';

const TIME_SLOTS: Record<string, { start: string; end: string }> = {
  '10:00 AM – 12:00 PM': { start: '10:00:00+05:30', end: '12:00:00+05:30' },
  '11:00 AM – 1:00 PM': { start: '11:00:00+05:30', end: '13:00:00+05:30' },
  '2:00 PM – 4:00 PM': { start: '14:00:00+05:30', end: '16:00:00+05:30' },
  '5:00 PM – 7:00 PM': { start: '17:00:00+05:30', end: '19:00:00+05:30' },
};

const DATE_OPTIONS: Record<string, string> = {
  '28 Nov 2026': '2026-11-28',
  '29 Nov 2026': '2026-11-29',
  '30 Nov 2026': '2026-11-30',
};

export function OrganiserDashboardPage() {
  const { user, isOrganiser } = useAuth();
  const { events, addOrganiserEvent } = useEvents();

  const [title, setTitle] = useState('Campus Build Night');
  const [category, setCategory] = useState('Technology');
  const [dateLabel, setDateLabel] = useState('28 Nov 2026');
  const [timeLabel, setTimeLabel] = useState('10:00 AM – 12:00 PM');
  const [venue, setVenue] = useState('Block 34 · Seminar Hall');
  const [regLink, setRegLink] = useState('go.lpu.in/build-night');
  const [checkClashes, setCheckClashes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');

  const liveCount = events.filter((e) => e.status === 'approved').length;
  const totalRegistrations = events.reduce((acc, e) => acc + (e.registration_count || 0), 0);

  const detectedClashes = useMemo(() => {
    if (!checkClashes) return [];
    const isoDate = DATE_OPTIONS[dateLabel] || '2026-11-28';
    const slot = TIME_SLOTS[timeLabel] || TIME_SLOTS['10:00 AM – 12:00 PM'];
    const startMs = new Date(`${isoDate}T${slot.start}`).getTime();
    const endMs = new Date(`${isoDate}T${slot.end}`).getTime();

    return events.filter((ev) => {
      const evStart = new Date(ev.start_time).getTime();
      const evEnd = new Date(ev.end_time).getTime();
      return startMs < evEnd && evStart < endMs;
    });
  }, [checkClashes, dateLabel, timeLabel, events]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setSubmittedMsg('');

    const isoDate = DATE_OPTIONS[dateLabel] || '2026-11-28';
    const slot = TIME_SLOTS[timeLabel] || TIME_SLOTS['10:00 AM – 12:00 PM'];
    const start_time = `${isoDate}T${slot.start}`;
    const end_time = `${isoDate}T${slot.end}`;

    try {
      if (isOrganiser) {
        await apiFetch('/events', {
          method: 'POST',
          body: JSON.stringify({
            title,
            description: `${title} organised at ${venue}. Register at ${regLink}.`,
            startTime: start_time,
            endTime: end_time,
            venueName: venue,
            capacity: 120,
            isFree: true,
          }),
        }).catch(() => null);
      }

      await addOrganiserEvent({
        title: title.trim(),
        description: `${title.trim()} hosted by ${user?.fullName || 'GDG LPU'} at ${venue}. Registration: ${regLink}`,
        category_id: `cat-${category.toLowerCase()}`,
        category_name: category,
        category_color: '#4E1994',
        club_id: 'club-gdg-lpu',
        club_name: user?.role === 'organiser' ? user.fullName : 'GDG LPU',
        venue_name: venue,
        is_online: false,
        start_time,
        end_time,
        registration_deadline: start_time,
        capacity: 120,
        is_free: true,
        ticket_price: 0,
        eligibility: 'All LPU students',
        target_audience: 'Campus community',
        status: 'approved',
        created_by: user?.id || 'usr-gdg',
        is_featured: false,
        registration_count: 0,
        available_seats: 120,
        tags: [category],
      });

      setSubmittedMsg(`"${title.trim()}" submitted for ${dateLabel} · ${timeLabel}.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-8">
      {/* Header */}
      <header className="flex items-start justify-between gap-4 pt-1">
        <div>
          <h1 className="page-title text-[#111827] dark:text-slate-100">Organiser</h1>
          <p className="text-[14px] text-[#6B7280] dark:text-slate-400 mt-1">
            Create a plan. Bring your campus together.
          </p>
        </div>
        <Link
          to={user ? '/account' : '/login'}
          className="md:hidden text-[15px] font-semibold text-[#4E1994] dark:text-purple-400 pt-1.5 flex-shrink-0"
        >
          Account
        </Link>
      </header>

      {/* 2-Column Lavender Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#F3EEFA] dark:bg-purple-950/40 px-4 py-3.5 flex items-center gap-3">
          <span className="text-[22px] font-bold text-[#4E1994] dark:text-purple-300 tabular-nums">
            {String(liveCount).padStart(2, '0')}
          </span>
          <span className="text-[13px] font-medium text-[#5B21B6] dark:text-purple-300/90">
            Live events
          </span>
        </div>

        <div className="rounded-2xl bg-[#F3EEFA] dark:bg-purple-950/40 px-4 py-3.5 flex items-center gap-3">
          <span className="text-[22px] font-bold text-[#4E1994] dark:text-purple-300 tabular-nums">
            {totalRegistrations}
          </span>
          <span className="text-[13px] font-medium text-[#5B21B6] dark:text-purple-300/90">
            Registrations
          </span>
        </div>
      </div>

      {/* Form Section Header */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-[18px] font-bold text-[#111827] dark:text-slate-100">
          Submit an event
        </h2>
        <span className="text-[12px] font-medium text-[#6B7280] dark:text-slate-400">
          Draft · GDG LPU
        </span>
      </div>

      {/* Submit Event Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="org-title" className="block text-[13px] font-medium text-[#6B7280] dark:text-slate-400">
            Title
          </label>
          <input
            id="org-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full h-12 px-4 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[15px] text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30 focus:border-[#4E1994]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="org-category" className="block text-[13px] font-medium text-[#6B7280] dark:text-slate-400">
            Category
          </label>
          <div className="relative">
            <select
              id="org-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-12 px-4 pr-10 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[15px] text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
            >
              <option value="Technology">Technology</option>
              <option value="Entrepreneurship">Entrepreneurship</option>
              <option value="Culture">Culture</option>
              <option value="Sports">Sports</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="org-date" className="block text-[13px] font-medium text-[#6B7280] dark:text-slate-400">
              Date
            </label>
            <div className="relative">
              <select
                id="org-date"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="w-full h-12 px-3.5 pr-9 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[14px] text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
              >
                {Object.keys(DATE_OPTIONS).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="org-time" className="block text-[13px] font-medium text-[#6B7280] dark:text-slate-400">
              Time
            </label>
            <div className="relative">
              <select
                id="org-time"
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                className="w-full h-12 px-3.5 pr-9 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[14px] text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
              >
                {Object.keys(TIME_SLOTS).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="org-venue" className="block text-[13px] font-medium text-[#6B7280] dark:text-slate-400">
            Venue
          </label>
          <div className="relative">
            <select
              id="org-venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full h-12 px-4 pr-10 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[15px] text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
            >
              <option value="Block 34 · Seminar Hall">Block 34 · Seminar Hall</option>
              <option value="UniPolis · Conference Room">UniPolis · Conference Room</option>
              <option value="UniPolis · Amphitheatre">UniPolis · Amphitheatre</option>
              <option value="Block 38 · Auditorium">Block 38 · Auditorium</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="org-link" className="block text-[13px] font-medium text-[#6B7280] dark:text-slate-400">
            Registration link
          </label>
          <input
            id="org-link"
            type="text"
            value={regLink}
            onChange={(e) => setRegLink(e.target.value)}
            className="w-full h-12 px-4 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[15px] text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30 focus:border-[#4E1994]"
          />
        </div>

        {/* Check for timing clashes toggle */}
        <label className="flex items-center gap-3 rounded-xl bg-[#F8F8FA] dark:bg-slate-900 border border-[#ECECF0] dark:border-slate-800 px-4 py-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={checkClashes}
            onChange={(e) => setCheckClashes(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-[#4E1994] focus:ring-[#4E1994]"
          />
          <span className="text-[14px] font-semibold text-[#4E1994] dark:text-purple-400">
            Check for timing clashes
          </span>
        </label>

        {/* Clash / Schedule Status Box */}
        {checkClashes ? (
          detectedClashes.length > 0 ? (
            <div className="rounded-xl bg-[#FEF5E7] dark:bg-amber-950/30 border border-[#FDE68A]/80 dark:border-amber-800/40 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#92400E] dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-[14px] font-bold text-[#92400E] dark:text-amber-300">
                  {detectedClashes.length} timing clash{detectedClashes.length > 1 ? 'es' : ''} found
                </p>
                <p className="text-[13px] text-[#92400E]/90 dark:text-amber-300/80">
                  Overlaps with {detectedClashes.map((c) => c.title).join(', ')}.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-[14px] font-bold text-emerald-800 dark:text-emerald-200">
                  Slot is clear
                </p>
                <p className="text-[13px] text-emerald-700 dark:text-emerald-300/80">
                  No overlapping campus events found for this time.
                </p>
              </div>
            </div>
          )
        ) : (
          <div className="rounded-xl bg-[#F8F8FA] dark:bg-slate-900 border border-[#ECECF0] dark:border-slate-800 p-4 space-y-0.5">
            <p className="text-[14px] font-semibold text-[#111827] dark:text-slate-100">
              Schedule with confidence
            </p>
            <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
              Check your slot before submitting.
            </p>
          </div>
        )}

        {submittedMsg && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 p-3.5 flex items-center gap-2.5 text-[13px] font-medium text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{submittedMsg}</span>
          </div>
        )}

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 rounded-xl bg-[#4E1994] hover:bg-[#3F1378] text-white font-semibold text-[15px] shadow-sm transition-colors disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Submit event'}
        </button>

        <p className="text-[12px] text-[#6B7280] dark:text-slate-400">
          Tap fields to customise ·{' '}
          <Link to="/organiser/events/new" className="text-[#4E1994] dark:text-purple-400 font-medium hover:underline">
            Open full event wizard
          </Link>
        </p>
      </form>
    </div>
  );
}
