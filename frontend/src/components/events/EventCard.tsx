import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { EventItem } from '../../api/types';

interface EventCardProps {
  event: EventItem;
  isSaved?: boolean;
  onToggleSave?: (eventId: string) => void;
  onSelect?: (event: EventItem) => void;
  showRemoveLink?: boolean;
}

export function formatEventTimeRange(startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function getDateBadgeParts(startIso: string) {
  const d = new Date(startIso);
  const day = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
  }).format(d);
  const month = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
  })
    .format(d)
    .toUpperCase();
  return { day, month };
}

export function EventCard({
  event,
  isSaved,
  onToggleSave,
  onSelect,
  showRemoveLink = false,
}: EventCardProps) {
  const { day, month } = getDateBadgeParts(event.start_time);
  const timeRange = formatEventTimeRange(event.start_time, event.end_time);
  const saved = isSaved ?? Boolean(event.is_saved);
  const venueLabel = event.is_online ? 'Online' : event.venue_name || 'LPU Campus';
  const isConcluded = event.status === 'completed';

  const handleCardClick = (e: React.MouseEvent) => {
    if (onSelect) {
      e.preventDefault();
      onSelect(event);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="group rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-card hover:border-[#C4ADEB] dark:hover:border-purple-800 transition-all flex items-start gap-3.5">
        {/* Left Event Thumbnail + Date Pill */}
        <Link
          to={`/events/${event.id}`}
          onClick={handleCardClick}
          className="relative flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden bg-[#F3EEFA] dark:bg-purple-950/50"
        >
          {event.poster_url ? (
            <img
              src={event.poster_url}
              alt={event.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#4E1994] dark:text-purple-300">
              <span className="text-xl font-bold leading-none">{day}</span>
              <span className="text-[11px] font-semibold tracking-wider mt-1">{month}</span>
            </div>
          )}
          <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-white/95 dark:bg-slate-900/95 text-[10px] font-bold text-[#4E1994] dark:text-purple-300 shadow-sm leading-none">
            {day} {month}
          </span>
        </Link>

        {/* Center Details */}
        <Link
          to={`/events/${event.id}`}
          onClick={handleCardClick}
          className="flex-1 min-w-0 space-y-0.5"
        >
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#4E1994] dark:text-purple-400 truncate">
              {event.category_name || 'Campus'}
            </p>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide flex-shrink-0 ${
                isConcluded
                  ? 'bg-slate-100 dark:bg-slate-800 text-[#6B7280] dark:text-slate-400'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {isConcluded ? 'Expired' : 'Ongoing'}
            </span>
          </div>
          <h3 className="text-[15px] font-bold text-[#111827] dark:text-slate-100 leading-snug group-hover:text-[#4E1994] dark:group-hover:text-purple-300 transition-colors line-clamp-1">
            {event.title}
          </h3>
          <p className="text-[12px] text-[#6B7280] dark:text-slate-400 leading-snug">
            {timeRange} · {event.club_name}
          </p>
          <p className="text-[12px] text-[#6B7280] dark:text-slate-400 leading-snug truncate">
            {venueLabel}
          </p>
          {/* Screen-reader / test metadata */}
          <span className="sr-only">{event.available_seats} seats left</span>
          <span className="sr-only">by {event.club_name}</span>
        </Link>

        {/* Right Bookmark Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleSave?.(event.id);
          }}
          aria-label={saved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
          aria-pressed={saved}
          className="flex-shrink-0 w-10 h-10 rounded-xl bg-[#F3EEFA] dark:bg-purple-950/50 hover:bg-[#EDE5F9] dark:hover:bg-purple-900/60 flex items-center justify-center text-[#4E1994] dark:text-purple-300 transition-colors"
        >
          <Bookmark
            className="w-[18px] h-[18px]"
            fill={saved ? 'currentColor' : 'none'}
            strokeWidth={2}
          />
        </button>
      </div>

      {showRemoveLink && (
        <div className="flex justify-end px-1">
          <button
            type="button"
            onClick={() => onToggleSave?.(event.id)}
            className="text-[13px] font-medium text-[#4E1994] dark:text-purple-400 hover:underline"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
