import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEvents } from '../../context/EventsContext';
import { EventItem } from '../../api/types';

function toIstDateKey(iso: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso));
}

function formatTimeShort(iso: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso));
}

export function CalendarPage() {
  const { events, openEventModal } = useEvents();

  // Default to November 2026 & Day 28 (matches Figma prototype)
  const [viewMonth, setViewMonth] = useState(() => new Date(2026, 10, 1));
  const [selectedKey, setSelectedKey] = useState('2026-11-28');

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventsByDay = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    for (const ev of events) {
      const key = toIstDateKey(ev.start_time);
      if (!map[key]) map[key] = [];
      map[key].push(ev);
    }
    return map;
  }, [events]);

  const selectedEvents = useMemo(() => {
    return (eventsByDay[selectedKey] || []).slice().sort(
      (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
    );
  }, [eventsByDay, selectedKey]);

  // Compute pairwise overlap on the selected day
  const clashInfo = useMemo(() => {
    const overlappingIds = new Set<string>();
    let clashWindow = '';
    let overlapLabel = '';

    for (let i = 0; i < selectedEvents.length; i++) {
      for (let j = i + 1; j < selectedEvents.length; j++) {
        const a = selectedEvents[i];
        const b = selectedEvents[j];
        const startMax = Math.max(new Date(a.start_time).getTime(), new Date(b.start_time).getTime());
        const endMin = Math.min(new Date(a.end_time).getTime(), new Date(b.end_time).getTime());
        if (startMax < endMin) {
          overlappingIds.add(a.id);
          overlappingIds.add(b.id);
          const diffMins = Math.round((endMin - startMax) / 60000);
          const hours = diffMins >= 60 ? `${Math.round((diffMins / 60) * 10) / 10} hour${diffMins === 60 ? '' : 's'}` : `${diffMins} mins`;
          clashWindow = `${formatTimeShort(new Date(startMax).toISOString())}–${formatTimeShort(new Date(endMin).toISOString())}`;
          overlapLabel = `These two events overlap by ${hours}.`;
        }
      }
    }
    return {
      hasClash: overlappingIds.size > 0,
      overlappingIds,
      clashWindow,
      overlapLabel,
    };
  }, [selectedEvents]);

  const monthLabel = viewMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const selectedDateHeading = useMemo(() => {
    const [y, m, d] = selectedKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  }, [selectedKey]);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-8">
      {/* Header */}
      <header className="pt-1">
        <h1 className="page-title text-[#111827] dark:text-slate-100">Your calendar</h1>
        <p className="text-[14px] text-[#6B7280] dark:text-slate-400 mt-1">
          Make space for what matters.
        </p>
      </header>

      {/* Month Row */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <h2 className="text-[18px] font-bold text-[#111827] dark:text-slate-100 tracking-tight">
            {monthLabel}
          </h2>
          <div className="flex items-center gap-0.5 ml-1">
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              aria-label="Previous month"
              className="p-1 rounded-lg text-[#6B7280] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              aria-label="Next month"
              className="p-1 rounded-lg text-[#6B7280] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <span className="text-[13px] font-semibold text-[#4E1994] dark:text-purple-400">
          LPU campus
        </span>
      </div>

      {/* Clean Minimal Calendar Grid */}
      <div className="space-y-2">
        <div className="grid grid-cols-7 text-center text-[12px] font-medium text-[#6B7280] dark:text-slate-400 py-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1.5 text-center">
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div key={`empty-${i}`} className="h-11" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const hasEvents = Boolean(eventsByDay[dateKey]?.length);
            const isSelected = selectedKey === dateKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedKey(dateKey)}
                aria-label={`${dayNum} ${monthLabel}${hasEvents ? ', has campus events' : ''}`}
                aria-pressed={isSelected}
                className={`relative mx-auto w-12 h-11 rounded-xl flex flex-col items-center justify-center text-[14px] font-medium transition-colors ${
                  isSelected
                    ? 'bg-[#4E1994] text-white font-bold shadow-sm'
                    : 'text-[#111827] dark:text-slate-200 hover:bg-[#F3EEFA] dark:hover:bg-purple-950/40'
                }`}
              >
                <span>{dayNum}</span>
                {hasEvents && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isSelected ? 'bg-white' : 'bg-[#4E1994] dark:bg-purple-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 pt-1 text-[12px] text-[#6B7280] dark:text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4E1994] dark:bg-purple-400 inline-block" />
          <span>Campus event</span>
        </div>
      </div>

      {/* Selected Day Header */}
      <div className="flex items-center justify-between pt-1">
        <h3 className="text-[17px] font-bold text-[#111827] dark:text-slate-100">
          {selectedDateHeading}
        </h3>
        <span className="text-[13px] font-medium text-[#6B7280] dark:text-slate-400">
          {selectedEvents.length} {selectedEvents.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      {/* Clash Warning Banner */}
      {clashInfo.hasClash && (
        <div
          role="status"
          className="rounded-2xl bg-[#FEF5E7] dark:bg-amber-950/30 border border-[#FDE68A]/70 dark:border-amber-800/40 p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-[#92400E] dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-[14px] font-bold text-[#92400E] dark:text-amber-300">
              Schedule clash · {clashInfo.clashWindow}
            </p>
            <p className="text-[13px] text-[#92400E]/90 dark:text-amber-300/80">
              {clashInfo.overlapLabel}
            </p>
          </div>
        </div>
      )}

      {/* Day Events List */}
      {selectedEvents.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-1">
          <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
            No events scheduled
          </p>
          <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
            Select a highlighted date (like 28 or 29 Nov) to view campus events.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {selectedEvents.map((ev) => {
            const isOverlapping = clashInfo.overlappingIds.has(ev.id);
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => openEventModal(ev)}
                className="w-full text-left rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-card hover:border-[#C4ADEB] transition-colors flex items-start gap-4"
              >
                {/* Thumbnail + Time Column */}
                {ev.poster_url && (
                  <img
                    src={ev.poster_url}
                    alt={ev.title}
                    className="w-14 h-14 rounded-xl object-cover flex-shrink-0 bg-[#F3EEFA]"
                  />
                )}
                <div className="w-20 flex-shrink-0 space-y-0.5 pt-0.5">
                  <p className="text-[13px] font-bold text-[#4E1994] dark:text-purple-400">
                    {formatTimeShort(ev.start_time)}
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
                    {formatTimeShort(ev.end_time)}
                  </p>
                </div>

                {/* Event Info */}
                <div className="flex-1 min-w-0 space-y-0.5">
                  <p className="text-[16px] font-bold text-[#111827] dark:text-slate-100 truncate">
                    {ev.title}
                  </p>
                  <p className="text-[13px] text-[#6B7280] dark:text-slate-400 truncate">
                    {ev.is_online ? 'Online · Campus Live' : ev.venue_name}
                  </p>
                  {isOverlapping && (
                    <p className="text-[13px] font-medium text-[#92400E] dark:text-amber-400 pt-0.5">
                      Overlapping event
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
