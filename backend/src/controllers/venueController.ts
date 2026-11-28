import { Request, Response } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { venueSchema, venueBlackoutSchema } from '../validators/index.js';
import { recordAuditLog } from '../middleware/audit.js';

export function getVenues(_req: Request, res: Response): void {
  const db = getDb();
  const venues = db.prepare(`
    SELECT v.*,
           (SELECT COUNT(*) FROM events e WHERE e.venue_id = v.id AND e.status = 'approved') as total_events_hosted
    FROM venues v
    ORDER BY v.name ASC
  `).all();

  sendSuccess(res, venues.map((v: any) => ({
    ...v,
    facilities: v.facilities ? JSON.parse(v.facilities) : [],
    isActive: Boolean(v.is_active),
  })));
}

export function getVenueById(req: Request, res: Response): void {
  const { id } = req.params;
  const db = getDb();

  const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(id) as any;
  if (!venue) {
    sendError(res, 'Venue not found', 404);
    return;
  }

  // Active bookings / upcoming events
  const upcomingEvents = db.prepare(`
    SELECT e.id, e.title, e.start_time, e.end_time, e.status, c.name as club_name
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    WHERE e.venue_id = ? AND e.status IN ('approved', 'pending_approval') AND e.end_time >= CURRENT_TIMESTAMP
    ORDER BY e.start_time ASC
  `).all(id);

  // Blackouts
  const blackouts = db.prepare(`
    SELECT b.*, p.full_name as created_by_name
    FROM venue_availability b
    LEFT JOIN users u ON b.created_by = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE b.venue_id = ? AND b.end_time >= CURRENT_TIMESTAMP
    ORDER BY b.start_time ASC
  `).all(id);

  sendSuccess(res, {
    ...venue,
    facilities: venue.facilities ? JSON.parse(venue.facilities) : [],
    isActive: Boolean(venue.is_active),
    upcomingEvents,
    blackouts,
  });
}

export function createVenue(req: AuthenticatedRequest, res: Response): void {
  const parsed = venueSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const db = getDb();
  const data = parsed.data;
  const id = crypto.randomUUID();

  db.prepare(`
    INSERT INTO venues (id, name, building, room_number, capacity, facilities, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    data.name,
    data.building,
    data.roomNumber || null,
    data.capacity,
    data.facilities ? JSON.stringify(data.facilities) : null,
    data.isActive ? 1 : 0
  );

  recordAuditLog(userId, 'CREATE_VENUE', 'venue', id, { name: data.name }, req.ip);
  sendSuccess(res, { id }, 'Venue created successfully', 201);
}

export function updateVenue(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const parsed = venueSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const db = getDb();
  const data = parsed.data;

  db.prepare(`
    UPDATE venues
    SET name = COALESCE(?, name),
        building = COALESCE(?, building),
        room_number = COALESCE(?, room_number),
        capacity = COALESCE(?, capacity),
        facilities = COALESCE(?, facilities),
        is_active = COALESCE(?, is_active),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    data.name || null,
    data.building || null,
    data.roomNumber || null,
    data.capacity || null,
    data.facilities ? JSON.stringify(data.facilities) : null,
    data.isActive !== undefined ? (data.isActive ? 1 : 0) : null,
    id
  );

  recordAuditLog(userId, 'UPDATE_VENUE', 'venue', id, undefined, req.ip);
  sendSuccess(res, null, 'Venue updated successfully');
}

export function getVenueSchedule(req: Request, res: Response): void {
  const { id } = req.params;
  const { start, end } = req.query as { start?: string; end?: string };
  const db = getDb();

  const events = db.prepare(`
    SELECT e.id, e.title, e.start_time, e.end_time, e.status, c.name as club_name, cat.color as category_color
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    WHERE e.venue_id = ?
      AND e.status IN ('approved', 'pending_approval')
      ${start ? 'AND e.end_time >= ?' : ''}
      ${end ? 'AND e.start_time <= ?' : ''}
    ORDER BY e.start_time ASC
  `).all(...[id, ...(start ? [start] : []), ...(end ? [end] : [])]);

  const blackouts = db.prepare(`
    SELECT id, title, start_time, end_time, reason
    FROM venue_availability
    WHERE venue_id = ?
      ${start ? 'AND end_time >= ?' : ''}
      ${end ? 'AND start_time <= ?' : ''}
    ORDER BY start_time ASC
  `).all(...[id, ...(start ? [start] : []), ...(end ? [end] : [])]);

  sendSuccess(res, { events, blackouts });
}

export function createVenueBlackout(req: AuthenticatedRequest, res: Response): void {
  const parsed = venueBlackoutSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const db = getDb();
  const data = parsed.data;
  const id = crypto.randomUUID();

  db.prepare(`
    INSERT INTO venue_availability (id, venue_id, title, start_time, end_time, reason, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.venueId, data.title, data.startTime, data.endTime, data.reason || null, userId);

  recordAuditLog(userId, 'CREATE_VENUE_BLACKOUT', 'venue_availability', id, { title: data.title }, req.ip);
  sendSuccess(res, { id }, 'Venue blackout slot scheduled', 201);
}

export function deleteVenueBlackout(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const userId = req.user!.id;
  const db = getDb();

  db.prepare('DELETE FROM venue_availability WHERE id = ?').run(id);

  recordAuditLog(userId, 'DELETE_VENUE_BLACKOUT', 'venue_availability', id, undefined, req.ip);
  sendSuccess(res, null, 'Blackout slot removed');
}
