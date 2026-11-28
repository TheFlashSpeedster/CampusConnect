import { Response } from 'express';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/response.js';

export function getCalendarEvents(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const userId = req.user?.id;
  const { start, end, category, club, venue, myEventsOnly } = req.query as Record<string, string>;

  const conditions: string[] = [];
  const params: unknown[] = [];

  // Default: approved events (or organiser/admin can see pending if filtered)
  conditions.push("e.status IN ('approved', 'pending_approval')");

  if (start) {
    conditions.push('e.end_time >= ?');
    params.push(start);
  }

  if (end) {
    conditions.push('e.start_time <= ?');
    params.push(end);
  }

  if (category) {
    conditions.push('(e.category_id = ? OR cat.slug = ?)');
    params.push(category, category);
  }

  if (club) {
    conditions.push('(e.club_id = ? OR c.slug = ?)');
    params.push(club, club);
  }

  if (venue) {
    conditions.push('e.venue_id = ?');
    params.push(venue);
  }

  if (myEventsOnly === 'true' && userId) {
    conditions.push(`(
      EXISTS (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}' AND r.status = 'confirmed')
      OR EXISTS (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = '${userId}')
    )`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const query = `
    SELECT e.id, e.title, e.start_time, e.end_time, e.is_online, e.status, e.capacity,
           c.id as club_id, c.name as club_name, c.logo_url as club_logo,
           cat.id as category_id, cat.name as category_name, cat.color as category_color,
           v.id as venue_id, v.name as venue_name, v.building as venue_building
           ${userId ? `, (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}' AND r.status = 'confirmed') as is_registered` : ', 0 as is_registered'}
           ${userId ? `, (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = '${userId}') as is_saved` : ', 0 as is_saved'}
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    ${whereSql}
    ORDER BY e.start_time ASC
  `;

  const rows = db.prepare(query).all(...params) as any[];

  sendSuccess(res, rows.map((ev) => ({
    ...ev,
    is_registered: Boolean(ev.is_registered),
    is_saved: Boolean(ev.is_saved),
  })));
}
