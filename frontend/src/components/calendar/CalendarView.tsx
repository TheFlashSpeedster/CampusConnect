import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, MapPin, Clock } from 'lucide-react';
import { EventItem } from '../../api/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface CalendarViewProps {
  events: EventItem[];
  currentDate: Date;
  onDateChange: (date: Date) => void;
  myEventsOnly: boolean;
  onMyEventsToggle: (val: boolean) => void;
}

type ViewMode = 'month' | 'week' | 'agenda';

export function CalendarView({
  events,
  currentDate,
  onDateChange,
  myEventsOnly,
  onMyEventsToggle,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('month');

  // Month navigation helpers
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevPeriod = () => {
    if (viewMode === 'month') {
      onDateChange(new Date(year, month - 1, 1));
    } else if (viewMode === 'week') {
      onDateChange(new Date(currentDate.getTime() - 7 * 24 * 3600 * 1000));
    } else {
      onDateChange(new Date(year, month - 1, 1));
    }
  };

  const nextPeriod = () => {
    if (viewMode === 'month') {
      onDateChange(new Date(year, month + 1, 1));
    } else if (viewMode === 'week') {
      onDateChange(new Date(currentDate.getTime() + 7 * 24 * 3600 * 1000));
    } else {
      onDateChange(new Date(year, month + 1, 1));
    }
  };

  const jumpToToday = () => {
    onDateChange(new Date());
  };

  // Month grid calculations
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: Array<{ dayNum: number; dateStr: string; isCurrentMonth: boolean; events: EventItem[] }> = [];

  // Previous month trailing days
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({ dayNum: d, dateStr, isCurrentMonth: false, events: [] });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayEvents = events.filter((e) => {
      // Compare in Asia/Kolkata date
      const eDate = new Date(e.start_time);
      const kYear = eDate.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', year: 'numeric' });
      const kMonth = eDate.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', month: '2-digit' });
      const kDay = eDate.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', day: '2-digit' });
      return `${kYear}-${kMonth}-${kDay}` === dateStr;
    });

    days.push({ dayNum: d, dateStr, isCurrentMonth: true, events: dayEvents });
  }

  const monthTitle = currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

  return (
    <div className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden text-xs">
      {/* Calendar Header Controls */}
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={jumpToToday}>
            Today
          </Button>
          <div className="flex items-center gap-1">
            <button
              onClick={prevPeriod}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={nextPeriod}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <h2 className="text-sm md:text-base font-bold text-slate-900 dark:text-slate-100 ml-1">
            {monthTitle}
          </h2>
        </div>

        {/* View Mode & Filter Toggles */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onMyEventsToggle(!myEventsOnly)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              myEventsOnly
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950 dark:border-indigo-800 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {myEventsOnly ? '✓ My Events Only' : 'All Events'}
          </button>

          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-100 dark:bg-slate-800">
            {(['month', 'agenda'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                  viewMode === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Month Grid View */}
      {viewMode === 'month' && (
        <div className="w-full">
          {/* Weekday Labels */}
          <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-500 font-semibold text-[11px] text-center py-2">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
            {days.map((d, idx) => {
              const isToday = d.dateStr === todayStr;
              return (
                <div
                  key={idx}
                  className={`min-h-[90px] md:min-h-[110px] p-1.5 flex flex-col justify-between transition-colors ${
                    !d.isCurrentMonth
                      ? 'bg-slate-50/40 dark:bg-slate-950/40 opacity-40'
                      : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`w-5 h-5 flex items-center justify-center rounded-full text-xs font-semibold ${
                        isToday
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {d.dayNum}
                    </span>
                    {d.events.length > 0 && (
                      <span className="text-[10px] font-bold text-slate-400">
                        {d.events.length}
                      </span>
                    )}
                  </div>

                  {/* Day Events List */}
                  <div className="flex-1 space-y-1 overflow-y-auto max-h-20 scrollbar-none">
                    {d.events.slice(0, 3).map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/events/${ev.id}`}
                        className="block px-1.5 py-0.5 rounded text-[10px] font-medium truncate transition-opacity hover:opacity-80"
                        style={{
                          backgroundColor: `${ev.category_color}18`,
                          color: ev.category_color,
                          borderLeft: `2.5px solid ${ev.category_color}`,
                        }}
                        title={ev.title}
                      >
                        {ev.title}
                      </Link>
                    ))}
                    {d.events.length > 3 && (
                      <span className="block text-[9px] text-slate-400 pl-1">
                        +{d.events.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agenda / List View */}
      {viewMode === 'agenda' && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[600px] overflow-y-auto">
          {events.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              No campus events scheduled for this period
            </div>
          ) : (
            events.map((ev) => {
              const startDate = new Date(ev.start_time);
              const formattedTime = new Intl.DateTimeFormat('en-IN', {
                timeZone: 'Asia/Kolkata',
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              }).format(startDate);

              return (
                <div
                  key={ev.id}
                  className="p-3 md:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge customColor={ev.category_color}>
                        {ev.category_name}
                      </Badge>
                      <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {formattedTime}
                      </span>
                    </div>

                    <Link to={`/events/${ev.id}`}>
                      <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100 hover:text-indigo-600">
                        {ev.title}
                      </h4>
                    </Link>

                    <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {ev.venue_name || 'Online'}
                      </span>
                      <span>·</span>
                      <span>by {ev.club_name}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {ev.is_registered && <Badge variant="success">Registered</Badge>}
                    <Link to={`/events/${ev.id}`}>
                      <Button size="sm" variant="outline">
                        View Event
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
