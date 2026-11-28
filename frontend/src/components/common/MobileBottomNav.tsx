import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, Calendar, Bookmark, Plus } from 'lucide-react';

export function MobileBottomNav() {
  const location = useLocation();
  const path = location.pathname;

  const isHome = path === '/';
  const isExplore = path.startsWith('/explore') || path.startsWith('/events');
  const isCalendar = path.startsWith('/calendar');
  const isSaved = path.startsWith('/saved') || path.startsWith('/my-events');
  const isOrganise = path.startsWith('/organise') || path.startsWith('/organiser');

  const tabs = [
    { to: '/', label: 'Home', icon: Home, active: isHome },
    { to: '/explore', label: 'Explore', icon: Search, active: isExplore },
    { to: '/calendar', label: 'Calendar', icon: Calendar, active: isCalendar },
    { to: '/saved', label: 'Saved', icon: Bookmark, active: isSaved },
    { to: '/organise', label: 'Organise', icon: Plus, active: isOrganise },
  ];

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-[#E5E7EB] dark:border-slate-800 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 items-center max-w-lg mx-auto px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={tab.active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 min-h-[44px] transition-colors ${
                tab.active
                  ? 'text-[#4E1994] dark:text-purple-400 font-semibold'
                  : 'text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-200 font-medium'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={tab.active ? 2.2 : 1.8} />
              <span className="text-[11px] leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
