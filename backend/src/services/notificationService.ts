import crypto from 'crypto';
import { getDb } from '../db/connection.js';

export function createNotification(
  userId: string,
  title: string,
  message: string,
  type: 'info' | 'registration' | 'reminder' | 'approval' | 'clash' | 'announcement' | 'waitlist' = 'info',
  link?: string
): void {
  try {
    const db = getDb();
    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, link)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, userId, title, message, type, link || null);
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}

export function notifyEventAttendees(
  eventId: string,
  title: string,
  message: string,
  type: 'info' | 'reminder' | 'announcement' = 'info'
): void {
  const db = getDb();
  const attendees = db.prepare(`
    SELECT user_id FROM event_registrations
    WHERE event_id = ? AND status = 'confirmed'
  `).all(eventId) as Array<{ user_id: string }>;

  for (const attendee of attendees) {
    createNotification(attendee.user_id, title, message, type, `/events/${eventId}`);
  }
}

export function notifyClubFollowers(
  clubId: string,
  title: string,
  message: string,
  link?: string
): void {
  const db = getDb();
  const followers = db.prepare(`
    SELECT user_id FROM club_follows WHERE club_id = ?
  `).all(clubId) as Array<{ user_id: string }>;

  for (const f of followers) {
    createNotification(f.user_id, title, message, 'announcement', link);
  }
}

export function notifyAdmins(
  title: string,
  message: string,
  type: 'approval' | 'clash' | 'info' = 'approval',
  link?: string
): void {
  const db = getDb();
  const admins = db.prepare(`
    SELECT id FROM users WHERE role IN ('venue_admin', 'super_admin')
  `).all() as Array<{ id: string }>;

  for (const a of admins) {
    createNotification(a.id, title, message, type, link);
  }
}
