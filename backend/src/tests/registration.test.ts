import { describe, it, expect, beforeAll } from 'vitest';
import { runMigrations } from '../db/migrate.js';
import { registerUserForEvent, cancelRegistration } from '../services/registrationService.js';
import { getDb } from '../db/connection.js';
import crypto from 'crypto';

describe('Event Registration & Waitlist Concurrency Workflow', () => {
  let testEventId: string;
  let student1Id: string;
  let student2Id: string;

  beforeAll(() => {
    runMigrations();
    const db = getDb();

    testEventId = 'test-limited-event-' + crypto.randomUUID();
    student1Id = 'test-student-1-' + crypto.randomUUID();
    student2Id = 'test-student-2-' + crypto.randomUUID();

    // Create 2 test students
    db.prepare("INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, 'dummy', 'student')").run(student1Id, `s1_${testEventId}@test.com`);
    db.prepare("INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, 'dummy', 'student')").run(student2Id, `s2_${testEventId}@test.com`);

    // Create an event with capacity = 1
    const now = Date.now();
    db.prepare(`
      INSERT INTO events (
        id, title, slug, description, category_id, club_id, start_time, end_time,
        registration_deadline, capacity, status, created_by
      ) VALUES (
        ?, 'Exclusive Micro-Workshop', ?, 'Exclusive test workshop with 1 seat capacity',
        'cat-tech', 'club-gdsc', ?, ?, ?, 1, 'approved', 'user-clubadmin'
      )
    `).run(
      testEventId,
      `micro-${testEventId}`,
      new Date(now + 1000000).toISOString(),
      new Date(now + 2000000).toISOString(),
      new Date(now + 800000).toISOString()
    );
  });

  it('should confirm the first registration and assign a ticket code', () => {
    const res = registerUserForEvent(student1Id, testEventId);
    expect(res.success).toBe(true);
    expect(res.status).toBe('confirmed');
    expect(res.ticketCode).toMatch(/^TKT-/);
  });

  it('should place the second student on the waitlist at position #1 when capacity is full', () => {
    const res = registerUserForEvent(student2Id, testEventId);
    expect(res.success).toBe(true);
    expect(res.status).toBe('waitlisted');
    expect(res.waitlistPosition).toBe(1);
  });

  it('should automatically promote the waitlisted student when the first student cancels', () => {
    const cancelRes = cancelRegistration(student1Id, testEventId);
    expect(cancelRes.success).toBe(true);

    const db = getDb();
    // Verify student2 is now promoted to confirmed in event_registrations
    const reg2 = db.prepare('SELECT status, ticket_code FROM event_registrations WHERE event_id = ? AND user_id = ?').get(testEventId, student2Id) as any;
    expect(reg2).toBeDefined();
    expect(reg2.status).toBe('confirmed');
    expect(reg2.ticket_code).toMatch(/^TKT-/);

    // Verify waitlist status changed to promoted
    const waitlistEntry = db.prepare('SELECT status FROM event_waitlist WHERE event_id = ? AND user_id = ?').get(testEventId, student2Id) as any;
    expect(waitlistEntry.status).toBe('promoted');
  });
});
