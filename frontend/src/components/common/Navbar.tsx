import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Search,
  Calendar,
  Bookmark,
  Plus,
  ShieldAlert,
  Moon,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export function Navbar() {
  const { user, isVenueAdmin, isSuperAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const path = location.pathname;

  const navItems = [
    { to: '/', label: 'Home', icon: Home, active: path === '/' },
    {
      to: '/explore',
      label: 'Explore',
      icon: Search,
      active: path.startsWith('/explore') || path.startsWith('/events'),
    },
    { to: '/calendar', label: 'Calendar', icon: Calendar, active: path.startsWith('/calendar') },
    {
      to: '/saved',
      label: 'Saved',
      icon: Bookmark,
      active: path.startsWith('/saved') || path.startsWith('/my-events'),
    },
    {
      to: '/organise',
      label: 'Organise',
      icon: Plus,
      active: path.startsWith('/organise') || path.startsWith('/organiser'),
    },
  ];

  return (
    <header className="hidden md:block sticky top-0 z-40 w-full border-b border-[#E5E7EB] dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-7">
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-xl bg-[#4E1994] flex items-center justify-center text-white font-bold text-xs shadow-sm">
              CC
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-[#111827] dark:text-slate-100 text-sm leading-tight tracking-tight">
                CampusConnect
              </span>
              <span className="text-[11px] text-[#6B7280] dark:text-slate-400 leading-tight">
                LPU campus
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={item.active ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    item.active
                      ? 'bg-[#F3EEFA] dark:bg-purple-950/60 text-[#4E1994] dark:text-purple-300 font-semibold'
                      : 'text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {(isVenueAdmin || isSuperAdmin) && (
              <Link
                to="/admin/approvals"
                aria-current={path.startsWith('/admin') ? 'page' : undefined}
                className={`px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  path.startsWith('/admin')
                    ? 'bg-[#F3EEFA] dark:bg-purple-950/60 text-[#4E1994] dark:text-purple-300 font-semibold'
                    : 'text-[#6B7280] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-100 hover:bg-slate-100/70'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Admin</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-[#6B7280] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <Link
            to="/account"
            aria-current={path === '/account' || path === '/profile' ? 'page' : undefined}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
              path === '/account' || path === '/profile'
                ? 'bg-[#4E1994] text-white'
                : 'bg-[#F3EEFA] dark:bg-purple-950/60 text-[#4E1994] dark:text-purple-300 hover:bg-[#EDE5F9]'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>{user ? user.fullName.split(' ')[0] : 'Account'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
