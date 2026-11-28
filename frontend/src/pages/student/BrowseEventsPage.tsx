import React, { useMemo, useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { useEvents } from '../../context/EventsContext';
import { EventCard } from '../../components/events/EventCard';

export function BrowseEventsPage() {
  const { events, savedIds, toggleSave, openEventModal } = useEvents();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ongoing' | 'expired'>('all');
  const [category, setCategory] = useState('all');
  const [eventType, setEventType] = useState('any');
  const [club, setClub] = useState('all');

  const categories = useMemo(
    () => Array.from(new Set(events.map((e) => e.category_name))).filter(Boolean),
    [events]
  );

  const clubs = useMemo(
    () => Array.from(new Set(events.map((e) => e.club_name))).filter(Boolean),
    [events]
  );

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      const q = search.trim().toLowerCase();
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !ev.club_name.toLowerCase().includes(q) &&
        !(ev.venue_name || '').toLowerCase().includes(q)
      ) {
        return false;
      }

      if (statusFilter === 'ongoing' && ev.status === 'completed') return false;
      if (statusFilter === 'expired' && ev.status !== 'completed') return false;

      if (category !== 'all' && ev.category_name !== category) return false;
      if (club !== 'all' && ev.club_name !== club) return false;

      if (eventType === 'free' && !ev.is_free) return false;
      if (eventType === 'paid' && ev.is_free) return false;
      if (eventType === 'online' && !ev.is_online) return false;
      if (eventType === 'in-person' && ev.is_online) return false;

      return true;
    });
  }, [events, search, statusFilter, category, club, eventType]);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-8">
      {/* Header */}
      <header className="pt-1">
        <h1 className="page-title text-[#111827] dark:text-slate-100">Explore</h1>
        <p className="text-[14px] text-[#6B7280] dark:text-slate-400 mt-1">
          Ongoing and concluded campus events from Macbease.
        </p>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#6B7280] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events or clubs"
          aria-label="Search events or clubs"
          className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#F6F6F9] dark:bg-slate-900 border border-[#ECECF0] dark:border-slate-800 text-[15px] text-[#111827] dark:text-slate-100 placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30 focus:border-[#4E1994]"
        />
      </div>

      {/* 2x2 Filter Selects */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="relative">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-11 pl-3.5 pr-9 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[13px] font-medium text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'ongoing' | 'expired')}
            className="w-full h-11 pl-3.5 pr-9 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[13px] font-medium text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
          >
            <option value="all">Ongoing & expired</option>
            <option value="ongoing">Ongoing only</option>
            <option value="expired">Expired only</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by event type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="w-full h-11 pl-3.5 pr-9 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[13px] font-medium text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
          >
            <option value="any">Any event type</option>
            <option value="free">Free entry</option>
            <option value="paid">Paid ticket</option>
            <option value="in-person">In-person</option>
            <option value="online">Online</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by club"
            value={club}
            onChange={(e) => setClub(e.target.value)}
            className="w-full h-11 pl-3.5 pr-9 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 text-[13px] font-medium text-[#111827] dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#4E1994]/30"
          >
            <option value="all">All clubs</option>
            {clubs.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#6B7280] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between pt-1">
        <p className="text-[15px] font-bold text-[#111827] dark:text-slate-100">
          {filtered.length} {filtered.length === 1 ? 'event' : 'events'} on campus
        </p>
        {(search || category !== 'all' || statusFilter !== 'all' || eventType !== 'any' || club !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setStatusFilter('all');
              setEventType('any');
              setClub('all');
            }}
            className="text-[13px] font-semibold text-[#4E1994] dark:text-purple-400 hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Events List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
          <p className="text-[15px] font-semibold text-[#111827] dark:text-slate-100">
            No events match these filters
          </p>
          <p className="text-[13px] text-[#6B7280] dark:text-slate-400">
            Try clearing a filter or searching for another keyword.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ev) => (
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
    </div>
  );
}
