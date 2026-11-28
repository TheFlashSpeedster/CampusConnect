import { getDb } from '../db/connection.js';
import { ConflictReport, ConflictSeverity, ConflictType } from '../types/index.js';
import { hasTimeOverlap } from '../utils/dateHelper.js';

export interface ClashCheckParams {
  venueId?: string | null;
  startTime: string;
  endTime: string;
  categoryId?: string;
  targetAudience?: string;
  excludeEventId?: string;
}

export interface ClashCheckResult {
  hasHardConflict: boolean;
  hasAdvisoryConflict: boolean;
  conflicts: ConflictReport[];
}

export function detectClashes(params: ClashCheckParams): ClashCheckResult {
  const db = getDb();
  const conflicts: ConflictReport[] = [];
  const { venueId, startTime, endTime, categoryId, targetAudience, excludeEventId } = params;

  // 1. HARD CONFLICT: Venue Blackout Availability
  if (venueId) {
    const blackouts = db.prepare(`
      SELECT b.id, b.title, b.start_time, b.end_time, b.reason, v.name as venue_name
      FROM venue_availability b
      JOIN venues v ON b.venue_id = v.id
      WHERE b.venue_id = ?
    `).all(venueId) as Array<{ id: string; title: string; start_time: string; end_time: string; reason?: string; venue_name: string }>;

    for (const b of blackouts) {
      if (hasTimeOverlap(startTime, endTime, b.start_time, b.end_time)) {
        conflicts.push({
          type: 'venue',
          severity: 'hard',
          venueName: b.venue_name,
          startTime: b.start_time,
          endTime: b.end_time,
          description: `Venue is blacked out for: "${b.title}" (${b.reason || 'Maintenance/Reserved'})`,
        });
      }
    }

    // 2. HARD CONFLICT: Overlapping Approved or Pending Events at the same venue
    const query = `
      SELECT e.id, e.title, e.start_time, e.end_time, e.status, v.name as venue_name, c.name as club_name
      FROM events e
      JOIN venues v ON e.venue_id = v.id
      JOIN clubs c ON e.club_id = c.id
      WHERE e.venue_id = ?
        AND e.status IN ('approved', 'pending_approval')
        ${excludeEventId ? 'AND e.id != ?' : ''}
    `;

    const queryParams = excludeEventId ? [venueId, excludeEventId] : [venueId];
    const venueEvents = db.prepare(query).all(...queryParams) as Array<{
      id: string;
      title: string;
      start_time: string;
      end_time: string;
      status: string;
      venue_name: string;
      club_name: string;
    }>;

    for (const ev of venueEvents) {
      if (hasTimeOverlap(startTime, endTime, ev.start_time, ev.end_time)) {
        conflicts.push({
          type: 'venue',
          severity: 'hard',
          conflictingEventId: ev.id,
          conflictingEventTitle: ev.title,
          venueName: ev.venue_name,
          startTime: ev.start_time,
          endTime: ev.end_time,
          description: `Venue conflict with ${ev.status === 'approved' ? 'approved' : 'pending'} event "${ev.title}" by ${ev.club_name}`,
        });
      }
    }
  }

  // 3. ADVISORY CONFLICT: Scheduling conflicts (major campus events overlapping in time)
  const campusEventsQuery = `
    SELECT e.id, e.title, e.start_time, e.end_time, e.category_id, e.target_audience, e.capacity,
           cat.name as category_name, c.name as club_name
    FROM events e
    JOIN event_categories cat ON e.category_id = cat.id
    JOIN clubs c ON e.club_id = c.id
    WHERE e.status = 'approved'
      ${excludeEventId ? 'AND e.id != ?' : ''}
  `;
  const allEvents = db.prepare(campusEventsQuery).all(
    ...(excludeEventId ? [excludeEventId] : [])
  ) as Array<{
    id: string;
    title: string;
    start_time: string;
    end_time: string;
    category_id: string;
    target_audience: string;
    capacity: number;
    category_name: string;
    club_name: string;
  }>;

  for (const ev of allEvents) {
    if (!hasTimeOverlap(startTime, endTime, ev.start_time, ev.end_time)) {
      continue;
    }

    // Skip if already flagged as hard venue conflict
    if (conflicts.some((c) => c.conflictingEventId === ev.id && c.severity === 'hard')) {
      continue;
    }

    // A. Audience conflict: same category or targeted audience
    const sameCategory = categoryId && ev.category_id === categoryId;
    const sameAudience = targetAudience && ev.target_audience && (
      ev.target_audience.toLowerCase() === targetAudience.toLowerCase() ||
      targetAudience.toLowerCase().includes(ev.target_audience.toLowerCase()) ||
      ev.target_audience.toLowerCase().includes(targetAudience.toLowerCase())
    );

    if (sameCategory || sameAudience) {
      conflicts.push({
        type: 'audience',
        severity: 'advisory',
        conflictingEventId: ev.id,
        conflictingEventTitle: ev.title,
        startTime: ev.start_time,
        endTime: ev.end_time,
        description: `Audience clash: "${ev.title}" by ${ev.club_name} targets ${ev.category_name} / ${ev.target_audience} at the same time`,
      });
    } else if (ev.capacity >= 200) {
      // B. Major schedule conflict
      conflicts.push({
        type: 'schedule',
        severity: 'advisory',
        conflictingEventId: ev.id,
        conflictingEventTitle: ev.title,
        startTime: ev.start_time,
        endTime: ev.end_time,
        description: `Major event scheduling clash: Large campus event "${ev.title}" (capacity ${ev.capacity}) is scheduled during this time window`,
      });
    }
  }

  const hasHardConflict = conflicts.some((c) => c.severity === 'hard');
  const hasAdvisoryConflict = conflicts.some((c) => c.severity === 'advisory');

  return {
    hasHardConflict,
    hasAdvisoryConflict,
    conflicts,
  };
}
