import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { registerUserForEvent, cancelRegistration } from '../services/registrationService.js';
import { getDb } from '../db/connection.js';

export function registerForEvent(req: AuthenticatedRequest, res: Response): void {
  const { eventId } = req.params;
  const userId = req.user!.id;

  try {
    const result = registerUserForEvent(userId, eventId);
    sendSuccess(res, result, result.message, result.status === 'confirmed' ? 200 : 202);
  } catch (err: any) {
    sendError(res, err.message || 'Registration failed', 400);
  }
}

export function cancelEventRegistration(req: AuthenticatedRequest, res: Response): void {
  const { eventId } = req.params;
  const userId = req.user!.id;

  try {
    const result = cancelRegistration(userId, eventId);
    sendSuccess(res, result, result.message);
  } catch (err: any) {
    sendError(res, err.message || 'Cancellation failed', 400);
  }
}

export function getMyRegistrations(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const db = getDb();

  const registrations = db.prepare(`
    SELECT r.id as registration_id, r.status as registration_status, r.ticket_code, r.registered_at,
           e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building,
           CASE WHEN a.id IS NOT NULL THEN 1 ELSE 0 END as attended
    FROM event_registrations r
    JOIN events e ON r.event_id = e.id
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    LEFT JOIN event_attendance a ON r.event_id = a.event_id AND r.user_id = a.user_id
    WHERE r.user_id = ?
    ORDER BY e.start_time ASC
  `).all(userId);

  // Also fetch waitlisted events
  const waitlisted = db.prepare(`
    SELECT w.id as waitlist_id, w.position, w.joined_at,
           e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building
    FROM event_waitlist w
    JOIN events e ON w.event_id = e.id
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    WHERE w.user_id = ? AND w.status = 'waiting'
    ORDER BY w.joined_at DESC
  `).all(userId);

  sendSuccess(res, {
    registrations: registrations.map((r: any) => ({ ...r, is_registered: true })),
    waitlisted,
  });
}

export function getMySavedEvents(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const db = getDb();

  const saved = db.prepare(`
    SELECT e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count,
           (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = ? AND r.status = 'confirmed') as is_registered,
           1 as is_saved
    FROM saved_events s
    JOIN events e ON s.event_id = e.id
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    WHERE s.user_id = ?
    ORDER BY s.created_at DESC
  `).all(userId, userId);

  sendSuccess(res, saved.map((s: any) => ({
    ...s,
    is_registered: Boolean(s.is_registered),
    is_saved: true,
  })));
}
