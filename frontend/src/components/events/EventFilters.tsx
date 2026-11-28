import React, { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '../common/Button';

export interface FilterState {
  search: string;
  category: string;
  club: string;
  venue: string;
  dateRange: string;
  isOnline: string;
  isFree: string;
  sortBy: string;
}

interface EventFiltersProps {
  filters: FilterState;
  onChange: (newFilters: FilterState) => void;
  categories: Array<{ id: string; name: string; slug: string }>;
  clubs: Array<{ id: string; name: string; slug: string }>;
  venues: Array<{ id: string; name: string }>;
}

export function EventFilters({
  filters,
  onChange,
  categories,
  clubs,
  venues,
}: EventFiltersProps) {
  const [showDrawer, setShowDrawer] = useState(false);

  const updateFilter = (key: keyof FilterState, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onChange({
      search: '',
      category: '',
      club: '',
      venue: '',
      dateRange: '',
      isOnline: '',
      isFree: '',
      sortBy: 'date',
    });
  };

  const activeFilterCount = [
    filters.category,
    filters.club,
    filters.venue,
    filters.dateRange,
    filters.isOnline,
    filters.isFree,
  ].filter(Boolean).length;

  return (
    <div className="w-full space-y-3">
      {/* Search Bar + Drawer Trigger */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search events, topics, or keywords..."
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs md:text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {filters.search && (
            <button
              onClick={() => updateFilter('search', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Drawer Toggle */}
        <Button
          variant={activeFilterCount > 0 ? 'primary' : 'outline'}
          size="md"
          icon={<SlidersHorizontal className="w-4 h-4" />}
          onClick={() => setShowDrawer(!showDrawer)}
        >
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-white text-indigo-600 dark:bg-slate-900 dark:text-indigo-400 text-[10px] font-bold flex items-center justify-center ml-0.5">
              {activeFilterCount}
            </span>
          )}
        </Button>

        {activeFilterCount > 0 && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-rose-600 dark:text-rose-400">
            Clear
          </Button>
        )}
      </div>

      {/* Horizontal Category Quick-Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        <button
          onClick={() => updateFilter('category', '')}
          className={`px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
            !filters.category
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-medium'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => updateFilter('category', cat.id === filters.category ? '' : cat.id)}
            className={`px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
              filters.category === cat.id
                ? 'bg-indigo-600 text-white font-medium'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Collapsible Filter Panel / Drawer */}
      {showDrawer && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* Organising Club */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Club / Organiser</label>
            <select
              value={filters.club}
              onChange={(e) => updateFilter('club', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">All Clubs</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Campus Venue */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Venue</label>
            <select
              value={filters.venue}
              onChange={(e) => updateFilter('venue', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">All Venues</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          {/* Mode (In-Person / Online) */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Format</label>
            <select
              value={filters.isOnline}
              onChange={(e) => updateFilter('isOnline', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">All Formats</option>
              <option value="false">In-Person Only</option>
              <option value="true">Online Only</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Sort By</label>
            <select
              value={filters.sortBy}
              onChange={(e) => updateFilter('sortBy', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="date">Date: Upcoming First</option>
              <option value="popular">Popularity: Most Registered</option>
              <option value="newest">Recently Added</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
