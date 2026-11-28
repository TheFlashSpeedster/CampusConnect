import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { createNotification } from './notificationService.js';

export interface RegistrationResult {
  success: boolean;
  status: 'confirmed' | 'waitlisted';
  ticketCode?: string;
  waitlistPosition?: number;
  message: string;
}

export function registerUserForEvent(userId: string, eventId: string): RegistrationResult {
  const db = getDb();

  return db.transaction(() => {
    // 1. Fetch event
    const event = db.prepare(`
      SELECT id, title, capacity, status, registration_deadline, is_online
      FROM events
      WHERE id = ?
    `).get(eventId) as { id: string; title: string; capacity: number; status: string; registration_deadline: string } | undefined;

    if (!event) {
      throw new Error('Event not found');
    }

    if (event.status !== 'approved') {
      throw new Error('This event is not currently open for registrations');
    }

    const now = new Date().getTime();
    if (new Date(event.registration_deadline).getTime() < now) {
      throw new Error('Registration deadline has passed');
    }

    // 2. Check if already registered
    const existingReg = db.prepare(`
      SELECT id, status FROM event_registrations WHERE event_id = ? AND user_id = ?
    `).get(eventId, userId) as { id: string; status: string } | undefined;

    if (existingReg && existingReg.status === 'confirmed') {
      throw new Error('You are already registered for this event');
    }

    // Check if in waitlist
    const existingWaitlist = db.prepare(`
      SELECT id, position FROM event_waitlist WHERE event_id = ? AND user_id = ? AND status = 'waiting'
    `).get(eventId, userId) as { id: string; position: number } | undefined;

    if (existingWaitlist) {
      throw new Error(`You are already on the waitlist at position #${existingWaitlist.position}`);
    }

    // 3. Count confirmed registrations
    const confirmedCount = (db.prepare(`
      SELECT COUNT(*) as cnt FROM event_registrations WHERE event_id = ? AND status = 'confirmed'
    `).get(eventId) as { cnt: number }).cnt;

    if (confirmedCount < event.capacity) {
      // Confirmed seat available
      const regId = existingReg?.id || crypto.randomUUID();
      const ticketCode = `TKT-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;

      if (existingReg) {
        db.prepare(`
          UPDATE event_registrations
          SET status = 'confirmed', ticket_code = ?, registered_at = CURRENT_TIMESTAMP, cancelled_at = NULL
          WHERE id = ?
        `).run(ticketCode, regId);
      } else {
        db.prepare(`
          INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
          VALUES (?, ?, ?, 'confirmed', ?)
        `).run(regId, eventId, userId, ticketCode);
      }

      // Notify user
      createNotification(
        userId,
        `Registration Confirmed: ${event.title}`,
        `Your seat for "${event.title}" is confirmed! Your ticket code is ${ticketCode}.`,
        'registration',
        `/events/${eventId}`
      );

      return {
        success: true,
        status: 'confirmed' as const,
        ticketCode,
        message: 'Successfully registered for event',
      };
    } else {
      // Event capacity reached -> Add to waitlist
      const waitlistCount = (db.prepare(`
        SELECT COUNT(*) as cnt FROM event_waitlist WHERE event_id = ? AND status = 'waiting'
      `).get(eventId) as { cnt: number }).cnt;

      const position = waitlistCount + 1;
      const waitlistId = crypto.randomUUID();

      db.prepare(`
        INSERT INTO event_waitlist (id, event_id, user_id, position, status)
        VALUES (?, ?, ?, ?, 'waiting')
        ON CONFLICT(event_id, user_id) DO UPDATE SET position = ?, status = 'waiting', joined_at = CURRENT_TIMESTAMP
      `).run(waitlistId, eventId, userId, position, position);

      createNotification(
        userId,
        `Waitlist Entry: ${event.title}`,
        `Event reached full capacity. You are placed on the waitlist at position #${position}.`,
        'waitlist',
        `/events/${eventId}`
      );

      return {
        success: true,
        status: 'waitlisted' as const,
        waitlistPosition: position,
        message: `Event is full. You have joined the waitlist at position #${position}`,
      };
    }
  })();
}

export function cancelRegistration(userId: string, eventId: string): { success: boolean; message: string } {
  const db = getDb();

  return db.transaction(() => {
    const reg = db.prepare(`
      SELECT id, status FROM event_registrations WHERE event_id = ? AND user_id = ? AND status = 'confirmed'
    `).get(eventId, userId) as { id: string; status: string } | undefined;

    const waitlistEntry = db.prepare(`
      SELECT id FROM event_waitlist WHERE event_id = ? AND user_id = ? AND status = 'waiting'
    `).get(eventId, userId) as { id: string } | undefined;

    if (!reg && !waitlistEntry) {
      throw new Error('No active registration or waitlist entry found');
    }

    if (waitlistEntry) {
      db.prepare(`
        UPDATE event_waitlist SET status = 'cancelled' WHERE id = ?
      `).run(waitlistEntry.id);

      return { success: true, message: 'Removed from waitlist' };
    }

    if (reg) {
      db.prepare(`
        UPDATE event_registrations SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(reg.id);

      // Check if there is someone next on the waitlist to promote!
      const nextWaitlist = db.prepare(`
        SELECT id, user_id FROM event_waitlist
        WHERE event_id = ? AND status = 'waiting'
        ORDER BY position ASC LIMIT 1
      `).get(eventId) as { id: string; user_id: string } | undefined;

      if (nextWaitlist) {
        const ticketCode = `TKT-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
        const newRegId = crypto.randomUUID();

        db.prepare(`
          INSERT INTO event_registrations (id, event_id, user_id, status, ticket_code)
          VALUES (?, ?, ?, 'confirmed', ?)
        `).run(newRegId, eventId, nextWaitlist.user_id, ticketCode);

        db.prepare(`
          UPDATE event_waitlist SET status = 'promoted', promoted_at = CURRENT_TIMESTAMP WHERE id = ?
        `).run(nextWaitlist.id);

        // Fetch event name for notification
        const event = db.prepare('SELECT title FROM events WHERE id = ?').get(eventId) as { title: string };

        createNotification(
          nextWaitlist.user_id,
          `Seat Available! Promoted from Waitlist`,
          `A seat opened up for "${event.title}"! Your registration is now confirmed. Ticket code: ${ticketCode}`,
          'waitlist',
          `/events/${eventId}`
        );
      }

      return { success: true, message: 'Registration cancelled successfully' };
    }

    return { success: true, message: 'Updated' };
  })();
}
