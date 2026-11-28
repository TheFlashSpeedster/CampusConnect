import React from 'react';

export function SkeletonCard() {
  return (
    <div className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden animate-pulse">
      <div className="w-full h-36 bg-slate-200 dark:bg-slate-800" />
      <div className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="w-20 h-4 bg-slate-200 dark:bg-slate-800 rounded-full" />
          <div className="w-14 h-4 bg-slate-200 dark:bg-slate-800 rounded-full" />
        </div>
        <div className="w-3/4 h-5 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="w-1/2 h-3.5 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="w-24 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="w-16 h-7 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
