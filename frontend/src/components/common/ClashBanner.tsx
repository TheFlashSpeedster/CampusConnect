import React from 'react';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { ConflictReport } from '../../api/types';

interface ClashBannerProps {
  conflicts: ConflictReport[];
  className?: string;
}

export function ClashBanner({ conflicts, className = '' }: ClashBannerProps) {
  if (!conflicts || conflicts.length === 0) return null;

  const hardConflicts = conflicts.filter((c) => c.severity === 'hard');
  const advisoryConflicts = conflicts.filter((c) => c.severity === 'advisory');

  return (
    <div className={`space-y-2 ${className}`}>
      {hardConflicts.length > 0 && (
        <div className="p-3 rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-900/60 text-rose-900 dark:text-rose-200 text-xs">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold block">Hard Venue Clash Detected ({hardConflicts.length})</span>
              <ul className="list-disc pl-4 space-y-0.5 text-rose-800 dark:text-rose-300">
                {hardConflicts.map((c, idx) => (
                  <li key={idx}>
                    {c.description}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                Venue approval is blocked until the timing or venue is adjusted.
              </p>
            </div>
          </div>
        </div>
      )}

      {advisoryConflicts.length > 0 && (
        <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 text-xs">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold block">Scheduling & Audience Clash Advisory ({advisoryConflicts.length})</span>
              <ul className="list-disc pl-4 space-y-0.5 text-amber-800 dark:text-amber-300">
                {advisoryConflicts.map((c, idx) => (
                  <li key={idx}>
                    {c.description}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                Advisory only. You may proceed if your event targets a different segment.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
