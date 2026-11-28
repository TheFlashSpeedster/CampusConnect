import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { useEvents } from '../../context/EventsContext';
import { useAuth } from '../../context/AuthContext';
import { EventCard } from '../../components/events/EventCard';

const CATEGORY_PILLS = [
  { key: 'all', label: 'All events' },
  { key: 'Tech & Coding', label: 'Tech' },
  { key: 'Cultural & Fests', label: 'Cultural' },
  { key: 'Meetups & Socials', label: 'Meetups' },
  { key: 'Sports & Gaming', label: 'Sports' },
];

export function DiscoveryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { events, savedIds, toggleSave, openEventModal } = useEvents();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.club_name.toLowerCase().includes(q) ||
        (ev.venue_name || '').toLowerCase().includes(q) ||
        ev.category_name.toLowerCase().includes(q);

      const matchesCat =
        activeCategory === 'all' || ev.category_name === activeCategory;

      return matchesSearch && matchesCat;
    });
  }, [events, searchQuery, activeCategory]);

  const ongoingEvents = useMemo(
    () => filteredEvents.filter((e) => e.status !== 'completed'),
    [filteredEvents]
  );
  const expiredEvents = useMemo(
    () => filteredEvents.filter((e) => e.status === 'completed').slice(0, 4),
    [filteredEvents]
  );

  // Detect any overlapping events on the same day
  const hasClash = useMemo(() => {
    for (let i = 0; i < events.length; i++) {
      for (let j = i + 1; j < events.length; j++) {
        const aStart = new Date(events[i].start_time).getTime();
        const aEnd = new Date(events[i].end_time).getTime();
        const bStart = new Date(events[j].start_time).getTime();
        const bEnd = new Date(events[j].end_time).getTime();
        if (aStart < bEnd && bStart < aEnd) return true;
      }
    }
    return false;
  }, [events]);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-8">
      {/* Mobile Header */}
      <header className="flex items-start justify-between gap-4 pt-1">
        <div>
          <h1 className="page-title text-[#111827] dark:text-slate-100">CampusConnect</h1>
          <p className="text-[14px] text-[#6B7280] dark:text-slate-400 mt-1">
            LPU campus · Real events from Macbease
          </p>
        </div>
        <Link
          to={user ? '/account' : '/login'}
          className="md:hidden text-[15px] font-semibold text-[#4E1994] dark:text-purple-400 pt-1.5 flex-shrink-0"
        >
          Account
        </Link>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#6B7280] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search events or clubs"
          aria-label="Search events or clubs"
          className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#F6F6F9] dark:bg-slate-900 border border-[#ECECF0] dark:border-slate-800 text-[15px] text-[#111827] dark:text-slate-100 placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30 focus:border-[#4E1994]"
        />
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {CATEGORY_PILLS.map((pill) => {
          const isActive = activeCategory === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => setActiveCategory(pill.key)}
              aria-pressed={isActive}
              className={`px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors min-h-[38px] ${
                isActive
                  ? 'bg-[#4E1994] text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-[#111827] dark:text-slate-200 border border-[#E5E7EB] dark:border-slate-800 hover:border-[#C4ADEB]'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Ongoing & Upcoming Events */}
      <section className="space-y-3.5 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-[#111827] dark:text-slate-100 tracking-tight">
            Ongoing & upcoming
          </h2>
          <Link
            to="/explore"
            className="text-[14px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline"
          >
            View all
          </Link>
        </div>

        {ongoingEvents.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-1.5">
            <p className="text-[14px] font-semibold text-[#111827] dark:text-slate-100">
              No ongoing events in this category
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
              className="text-[13px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline"
            >
              Show all events
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {ongoingEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                isSaved={savedIds.includes(ev.id)}
                onToggleSave={toggleSave}
                onSelect={openEventModal}
              />
            ))}
          </div>
        )}
      </section>

      {/* Clash Nudge Banner */}
      {hasClash && (
        <button
          type="button"
          onClick={() => navigate('/calendar')}
          className="w-full text-left rounded-2xl bg-[#F3EEFA] dark:bg-purple-950/40 hover:bg-[#EDE5F9] dark:hover:bg-purple-950/60 transition-colors p-4 flex items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-[15px] font-bold text-[#4E1994] dark:text-purple-300">
              Two plans, one time slot
            </p>
            <p className="text-[13px] text-[#5B21B6]/90 dark:text-purple-300/80">
              Check your calendar before registering.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-[#4E1994] dark:text-purple-300 flex-shrink-0" />
        </button>
      )}

      {/* Expired / Past Events */}
      {expiredEvents.length > 0 && (
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-[#111827] dark:text-slate-100 tracking-tight">
              Past & concluded events
            </h2>
            <Link
              to="/explore"
              className="text-[13px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline"
            >
              Browse archive
            </Link>
          </div>

          <div className="space-y-3">
            {expiredEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                isSaved={savedIds.includes(ev.id)}
                onToggleSave={toggleSave}
                onSelect={openEventModal}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
