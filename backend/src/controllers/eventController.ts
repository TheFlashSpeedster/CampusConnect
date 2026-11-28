import { Response } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { eventSchema, baseEventSchema, checkClashSchema } from '../validators/index.js';
import { detectClashes } from '../services/clashDetectionService.js';
import { getPersonalizedRecommendations } from '../services/recommendationService.js';
import { createNotification, notifyAdmins, notifyEventAttendees } from '../services/notificationService.js';
import { slugify } from '../utils/dateHelper.js';
import { recordAuditLog } from '../middleware/audit.js';

export function getEvents(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const userId = req.user?.id;

  const {
    search,
    category,
    club,
    venue,
    isOnline,
    isFree,
    status = 'approved',
    dateFrom,
    dateTo,
    sortBy = 'date', // 'date' | 'popular' | 'newest'
    page = '1',
    limit = '12',
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const offset = (pageNum - 1) * limitNum;

  const whereConditions: string[] = [];
  const params: unknown[] = [];

  // Filter status
  if (status && status !== 'all') {
    whereConditions.push('e.status = ?');
    params.push(status);
  }

  // Search query in title or description
  if (search && search.trim()) {
    whereConditions.push('(e.title LIKE ? OR e.description LIKE ? OR e.target_audience LIKE ?)');
    const searchTerm = `%${search.trim()}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (category) {
    whereConditions.push('(e.category_id = ? OR cat.slug = ?)');
    params.push(category, category);
  }

  if (club) {
    whereConditions.push('(e.club_id = ? OR c.slug = ?)');
    params.push(club, club);
  }

  if (venue) {
    whereConditions.push('e.venue_id = ?');
    params.push(venue);
  }

  if (isOnline !== undefined && isOnline !== '') {
    whereConditions.push('e.is_online = ?');
    params.push(isOnline === 'true' || isOnline === '1' ? 1 : 0);
  }

  if (isFree !== undefined && isFree !== '') {
    whereConditions.push('e.is_free = ?');
    params.push(isFree === 'true' || isFree === '1' ? 1 : 0);
  }

  if (dateFrom) {
    whereConditions.push('e.end_time >= ?');
    params.push(dateFrom);
  }

  if (dateTo) {
    whereConditions.push('e.start_time <= ?');
    params.push(dateTo);
  }

  const whereSql = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

  let orderSql = 'ORDER BY e.start_time ASC';
  if (sortBy === 'popular') {
    orderSql = 'ORDER BY registration_count DESC, e.start_time ASC';
  } else if (sortBy === 'newest') {
    orderSql = 'ORDER BY e.created_at DESC';
  }

  // Count total matching items
  const countQuery = `
    SELECT COUNT(*) as total
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    ${whereSql}
  `;
  const totalCount = (db.prepare(countQuery).get(...params) as { total: number }).total;

  // Fetch paginated events
  const dataQuery = `
    SELECT e.*, c.name as club_name, c.logo_url as club_logo, c.slug as club_slug,
           cat.name as category_name, cat.color as category_color, cat.slug as category_slug,
           v.name as venue_name, v.building as venue_building,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count
           ${userId ? `, (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}' AND r.status = 'confirmed') as is_registered` : ', 0 as is_registered'}
           ${userId ? `, (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = '${userId}') as is_saved` : ', 0 as is_saved'}
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    ${whereSql}
    ${orderSql}
    LIMIT ? OFFSET ?
  `;

  const rows = db.prepare(dataQuery).all(...params, limitNum, offset) as any[];

  const items = rows.map((ev) => ({
    ...ev,
    is_registered: Boolean(ev.is_registered),
    is_saved: Boolean(ev.is_saved),
    available_seats: Math.max(0, ev.capacity - (ev.registration_count || 0)),
  }));

  sendSuccess(res, items, undefined, 200, {
    total: totalCount,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(totalCount / limitNum),
  });
}

export function getDiscoveryFeed(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const userId = req.user?.id;
  const now = new Date();
  const nowIso = now.toISOString();

  // 1. Recommended events
  const recommended = getPersonalizedRecommendations(userId, 6);

  // 2. Events today (next 24 hours)
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const todayEvents = db.prepare(`
    SELECT e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count
           ${userId ? `, (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}' AND r.status = 'confirmed') as is_registered` : ', 0 as is_registered'}
           ${userId ? `, (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = '${userId}') as is_saved` : ', 0 as is_saved'}
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    WHERE e.status = 'approved' AND e.end_time >= ? AND e.start_time <= ?
    ORDER BY e.start_time ASC
    LIMIT 6
  `).all(nowIso, tomorrow) as any[];

  // 3. Events this week (next 7 days)
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const thisWeekEvents = db.prepare(`
    SELECT e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count
           ${userId ? `, (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}' AND r.status = 'confirmed') as is_registered` : ', 0 as is_registered'}
           ${userId ? `, (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = '${userId}') as is_saved` : ', 0 as is_saved'}
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    WHERE e.status = 'approved' AND e.start_time >= ? AND e.start_time <= ?
    ORDER BY e.start_time ASC
    LIMIT 6
  `).all(nowIso, nextWeek) as any[];

  // 4. Popular events
  const popularEvents = db.prepare(`
    SELECT e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count
           ${userId ? `, (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}' AND r.status = 'confirmed') as is_registered` : ', 0 as is_registered'}
           ${userId ? `, (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = '${userId}') as is_saved` : ', 0 as is_saved'}
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    WHERE e.status = 'approved' AND e.end_time > ?
    ORDER BY registration_count DESC, e.start_time ASC
    LIMIT 6
  `).all(nowIso) as any[];

  // 5. Followed clubs events (if logged in)
  let followedClubsEvents: any[] = [];
  if (userId) {
    followedClubsEvents = db.prepare(`
      SELECT e.*, c.name as club_name, c.logo_url as club_logo,
             cat.name as category_name, cat.color as category_color,
             v.name as venue_name, v.building as venue_building,
             (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count,
             (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = ? AND r.status = 'confirmed') as is_registered,
             (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = ?) as is_saved
      FROM events e
      JOIN clubs c ON e.club_id = c.id
      JOIN club_follows cf ON c.id = cf.club_id AND cf.user_id = ?
      JOIN event_categories cat ON e.category_id = cat.id
      LEFT JOIN venues v ON e.venue_id = v.id
      WHERE e.status = 'approved' AND e.end_time > ?
      ORDER BY e.start_time ASC
      LIMIT 6
    `).all(userId, userId, userId, nowIso) as any[];
  }

  sendSuccess(res, {
    recommended,
    today: todayEvents.map((e) => ({ ...e, is_registered: Boolean(e.is_registered), is_saved: Boolean(e.is_saved) })),
    thisWeek: thisWeekEvents.map((e) => ({ ...e, is_registered: Boolean(e.is_registered), is_saved: Boolean(e.is_saved) })),
    popular: popularEvents.map((e) => ({ ...e, is_registered: Boolean(e.is_registered), is_saved: Boolean(e.is_saved) })),
    followedClubs: followedClubsEvents.map((e) => ({ ...e, is_registered: Boolean(e.is_registered), is_saved: Boolean(e.is_saved) })),
  });
}

export function getEventById(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const userId = req.user?.id;
  const db = getDb();

  const event = db.prepare(`
    SELECT e.*, c.name as club_name, c.logo_url as club_logo, c.slug as club_slug, c.description as club_description,
           cat.name as category_name, cat.color as category_color, cat.slug as category_slug,
           v.name as venue_name, v.building as venue_building, v.room_number as venue_room, v.capacity as venue_capacity,
           p.full_name as creator_name,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count
           ${userId ? `, (SELECT r.status FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}') as registration_status` : ', NULL as registration_status'}
           ${userId ? `, (SELECT r.ticket_code FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = '${userId}') as ticket_code` : ', NULL as ticket_code'}
           ${userId ? `, (SELECT w.position FROM event_waitlist w WHERE w.event_id = e.id AND w.user_id = '${userId}' AND w.status = 'waiting') as waitlist_position` : ', NULL as waitlist_position'}
           ${userId ? `, (SELECT 1 FROM saved_events s WHERE s.event_id = e.id AND s.user_id = '${userId}') as is_saved` : ', 0 as is_saved'}
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    LEFT JOIN users u ON e.created_by = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE e.id = ? OR e.slug = ?
  `).get(id, id) as any;

  if (!event) {
    sendError(res, 'Event not found', 404);
    return;
  }

  // Fetch tags
  const tags = db.prepare(`
    SELECT t.name FROM event_tags t
    JOIN event_tag_relations r ON t.id = r.tag_id
    WHERE r.event_id = ?
  `).all(event.id) as Array<{ name: string }>;

  // Fetch conflicts if user is organiser, club_admin, venue_admin, or super_admin
  let conflicts: any[] = [];
  if (req.user && ['organiser', 'club_admin', 'venue_admin', 'super_admin'].includes(req.user.role)) {
    conflicts = db.prepare(`
      SELECT * FROM event_conflicts WHERE event_id = ? ORDER BY created_at DESC
    `).all(event.id);
  }

  sendSuccess(res, {
    ...event,
    tags: tags.map((t) => t.name),
    is_registered: event.registration_status === 'confirmed',
    is_saved: Boolean(event.is_saved),
    available_seats: Math.max(0, event.capacity - (event.registration_count || 0)),
    conflicts,
  });
}

export function checkClashesEndpoint(req: AuthenticatedRequest, res: Response): void {
  const parsed = checkClashSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Invalid clash check parameters', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const result = detectClashes(parsed.data);
  sendSuccess(res, result);
}

export function createEvent(req: AuthenticatedRequest, res: Response): void {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const userRole = req.user!.role;
  const data = parsed.data;
  const db = getDb();

  // Run clash detection
  const clashResult = detectClashes({
    venueId: data.venueId,
    startTime: data.startTime,
    endTime: data.endTime,
    categoryId: data.categoryId,
    targetAudience: data.targetAudience,
  });

  // If hard venue conflict exists and requested status is 'pending_approval' or 'approved', block unless user is admin
  if (clashResult.hasHardConflict && data.status !== 'draft' && userRole !== 'super_admin' && userRole !== 'venue_admin') {
    sendError(res, 'Cannot submit event with hard venue conflicts. Please select another time or venue.', 409, 'CLASH_DETECTED', clashResult.conflicts);
    return;
  }

  const eventId = crypto.randomUUID();
  const slug = `${slugify(data.title)}-${crypto.randomBytes(3).toString('hex')}`;
  const initialStatus = data.status || 'pending_approval';

  db.transaction(() => {
    db.prepare(`
      INSERT INTO events (
        id, title, slug, description, short_description, category_id, club_id, venue_id,
        is_online, meeting_link, start_time, end_time, registration_deadline, capacity,
        is_free, ticket_price, eligibility, target_audience, contact_email, contact_phone,
        poster_url, status, created_by
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?
      )
    `).run(
      eventId,
      data.title,
      slug,
      data.description,
      data.shortDescription || null,
      data.categoryId,
      data.clubId,
      data.venueId || null,
      data.isOnline ? 1 : 0,
      data.meetingLink || null,
      data.startTime,
      data.endTime,
      data.registrationDeadline,
      data.capacity,
      data.isFree ? 1 : 0,
      data.ticketPrice || 0,
      data.eligibility || 'Open to all students',
      data.targetAudience || 'All Students',
      data.contactEmail || null,
      data.contactPhone || null,
      data.posterUrl || null,
      initialStatus,
      userId
    );

    // Save tags
    if (data.tags && data.tags.length > 0) {
      for (const tag of data.tags) {
        let tagRecord = db.prepare('SELECT id FROM event_tags WHERE name = ?').get(tag) as { id: string } | undefined;
        let tagId = tagRecord?.id;
        if (!tagId) {
          tagId = crypto.randomUUID();
          db.prepare('INSERT INTO event_tags (id, name) VALUES (?, ?)').run(tagId, tag);
        }
        db.prepare('INSERT INTO event_tag_relations (event_id, tag_id) VALUES (?, ?)').run(eventId, tagId);
      }
    }

    // Log detected conflicts
    if (clashResult.conflicts.length > 0) {
      const conflictStmt = db.prepare(`
        INSERT INTO event_conflicts (id, event_id, conflicting_event_id, conflict_type, severity, description)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const c of clashResult.conflicts) {
        conflictStmt.run(crypto.randomUUID(), eventId, c.conflictingEventId || null, c.type, c.severity, c.description);
      }
    }

    // Record initial approval status
    db.prepare(`
      INSERT INTO event_approvals (id, event_id, action, actor_id, reason)
      VALUES (?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), eventId, initialStatus === 'draft' ? 'submitted' : 'submitted', userId, 'Initial submission');
  })();

  if (initialStatus === 'pending_approval') {
    notifyAdmins(
      'New Event Submitted for Approval',
      `"${data.title}" was submitted and is pending review.`,
      'approval',
      `/admin/approvals`
    );
  }

  recordAuditLog(userId, 'CREATE_EVENT', 'event', eventId, { title: data.title, status: initialStatus }, req.ip);

  sendSuccess(res, {
    id: eventId,
    slug,
    status: initialStatus,
    clashes: clashResult,
  }, 'Event created successfully', 201);
}

export function updateEvent(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const parsed = baseEventSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const userRole = req.user!.role;
  const db = getDb();

  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as any;
  if (!existing) {
    sendError(res, 'Event not found', 404);
    return;
  }

  // Permission check: only creator, club_admin for this club, venue_admin, or super_admin
  if (userRole !== 'super_admin' && userRole !== 'venue_admin' && existing.created_by !== userId) {
    // Check if user is club_admin of this club
    const isClubAdmin = db.prepare(`
      SELECT 1 FROM club_members WHERE club_id = ? AND user_id = ? AND role = 'admin'
    `).get(existing.club_id, userId);

    if (!isClubAdmin) {
      sendError(res, 'You do not have permission to edit this event', 403);
      return;
    }
  }

  const data = parsed.data;

  // Run clash check if timing or venue changes
  const newVenueId = data.venueId !== undefined ? data.venueId : existing.venue_id;
  const newStart = data.startTime || existing.start_time;
  const newEnd = data.endTime || existing.end_time;
  const newCategory = data.categoryId || existing.category_id;
  const newAudience = data.targetAudience || existing.target_audience;

  const clashResult = detectClashes({
    venueId: newVenueId,
    startTime: newStart,
    endTime: newEnd,
    categoryId: newCategory,
    targetAudience: newAudience,
    excludeEventId: id,
  });

  if (clashResult.hasHardConflict && data.status !== 'draft' && userRole !== 'super_admin' && userRole !== 'venue_admin') {
    sendError(res, 'Cannot update event: venue has hard scheduling conflicts with other approved events.', 409, 'CLASH_DETECTED', clashResult.conflicts);
    return;
  }

  db.transaction(() => {
    db.prepare(`
      UPDATE events
      SET title = COALESCE(?, title),
          description = COALESCE(?, description),
          short_description = COALESCE(?, short_description),
          category_id = COALESCE(?, category_id),
          venue_id = ?,
          is_online = COALESCE(?, is_online),
          meeting_link = COALESCE(?, meeting_link),
          start_time = COALESCE(?, start_time),
          end_time = COALESCE(?, end_time),
          registration_deadline = COALESCE(?, registration_deadline),
          capacity = COALESCE(?, capacity),
          is_free = COALESCE(?, is_free),
          ticket_price = COALESCE(?, ticket_price),
          eligibility = COALESCE(?, eligibility),
          target_audience = COALESCE(?, target_audience),
          contact_email = COALESCE(?, contact_email),
          contact_phone = COALESCE(?, contact_phone),
          poster_url = COALESCE(?, poster_url),
          status = COALESCE(?, status),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      data.title || null,
      data.description || null,
      data.shortDescription || null,
      data.categoryId || null,
      newVenueId,
      data.isOnline !== undefined ? (data.isOnline ? 1 : 0) : null,
      data.meetingLink || null,
      data.startTime || null,
      data.endTime || null,
      data.registrationDeadline || null,
      data.capacity || null,
      data.isFree !== undefined ? (data.isFree ? 1 : 0) : null,
      data.ticketPrice || null,
      data.eligibility || null,
      data.targetAudience || null,
      data.contactEmail || null,
      data.contactPhone || null,
      data.posterUrl || null,
      data.status || null,
      id
    );

    // Refresh conflicts
    db.prepare('DELETE FROM event_conflicts WHERE event_id = ?').run(id);
    if (clashResult.conflicts.length > 0) {
      const conflictStmt = db.prepare(`
        INSERT INTO event_conflicts (id, event_id, conflicting_event_id, conflict_type, severity, description)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const c of clashResult.conflicts) {
        conflictStmt.run(crypto.randomUUID(), id, c.conflictingEventId || null, c.type, c.severity, c.description);
      }
    }
  })();

  // If time or venue changed, notify registered students!
  if (data.startTime || data.endTime || data.venueId) {
    notifyEventAttendees(id, `Schedule Update: ${existing.title}`, `The venue or time for "${existing.title}" has been updated. Please check the event page.`);
  }

  recordAuditLog(userId, 'UPDATE_EVENT', 'event', id, { title: existing.title }, req.ip);
  sendSuccess(res, { id, clashes: clashResult }, 'Event updated successfully');
}

export function cancelEvent(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const userId = req.user!.id;
  const userRole = req.user!.role;
  const db = getDb();

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as any;
  if (!event) {
    sendError(res, 'Event not found', 404);
    return;
  }

  if (userRole !== 'super_admin' && event.created_by !== userId) {
    sendError(res, 'Not authorized to cancel this event', 403);
    return;
  }

  db.prepare("UPDATE events SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);

  notifyEventAttendees(id, `Event Cancelled: ${event.title}`, `"${event.title}" has been cancelled by the organisers. We apologize for the inconvenience.`);

  recordAuditLog(userId, 'CANCEL_EVENT', 'event', id, { title: event.title }, req.ip);
  sendSuccess(res, null, 'Event cancelled successfully');
}

export function toggleSaveEvent(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const userId = req.user!.id;
  const db = getDb();

  const existing = db.prepare('SELECT 1 FROM saved_events WHERE user_id = ? AND event_id = ?').get(userId, id);

  if (existing) {
    db.prepare('DELETE FROM saved_events WHERE user_id = ? AND event_id = ?').run(userId, id);
    sendSuccess(res, { saved: false }, 'Event removed from saved list');
  } else {
    db.prepare('INSERT INTO saved_events (user_id, event_id) VALUES (?, ?)').run(userId, id);
    sendSuccess(res, { saved: true }, 'Event saved to your favourites');
  }
}

export function getEventAttendees(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const db = getDb();

  const attendees = db.prepare(`
    SELECT r.id, r.user_id, r.status, r.ticket_code, r.registered_at,
           p.full_name, p.roll_number, p.department, p.year_of_study, u.email,
           a.marked_at as attended_at
    FROM event_registrations r
    JOIN users u ON r.user_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    LEFT JOIN event_attendance a ON r.event_id = a.event_id AND r.user_id = a.user_id
    WHERE r.event_id = ?
    ORDER BY r.registered_at ASC
  `).all(id);

  const waitlist = db.prepare(`
    SELECT w.id, w.user_id, w.position, w.status, w.joined_at,
           p.full_name, p.roll_number, p.department, u.email
    FROM event_waitlist w
    JOIN users u ON w.user_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE w.event_id = ? AND w.status = 'waiting'
    ORDER BY w.position ASC
  `).all(id);

  sendSuccess(res, { attendees, waitlist });
}

export function markAttendance(req: AuthenticatedRequest, res: Response): void {
  const { id: eventId } = req.params;
  const { userId, ticketCode } = req.body;
  const markedBy = req.user!.id;
  const db = getDb();

  let targetUserId = userId;

  if (ticketCode) {
    const reg = db.prepare('SELECT user_id FROM event_registrations WHERE event_id = ? AND ticket_code = ?').get(eventId, ticketCode) as { user_id: string } | undefined;
    if (!reg) {
      sendError(res, 'Invalid ticket code for this event', 400);
      return;
    }
    targetUserId = reg.user_id;
  }

  if (!targetUserId) {
    sendError(res, 'User ID or Ticket Code is required', 400);
    return;
  }

  const attendanceId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO event_attendance (id, event_id, user_id, marked_by)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(event_id, user_id) DO NOTHING
  `).run(attendanceId, eventId, targetUserId, markedBy);

  // Update registration status to attended
  db.prepare(`
    UPDATE event_registrations SET status = 'attended' WHERE event_id = ? AND user_id = ?
  `).run(eventId, targetUserId);

  sendSuccess(res, null, 'Attendance recorded successfully');
}

export function exportAttendeesCsv(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const db = getDb();

  const event = db.prepare('SELECT title FROM events WHERE id = ?').get(id) as { title: string } | undefined;
  if (!event) {
    sendError(res, 'Event not found', 404);
    return;
  }

  const attendees = db.prepare(`
    SELECT r.ticket_code, p.full_name, u.email, p.roll_number, p.department, r.status, r.registered_at,
           CASE WHEN a.id IS NOT NULL THEN 'Yes' ELSE 'No' END as attended
    FROM event_registrations r
    JOIN users u ON r.user_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    LEFT JOIN event_attendance a ON r.event_id = a.event_id AND r.user_id = a.user_id
    WHERE r.event_id = ?
    ORDER BY r.registered_at ASC
  `).all(id) as any[];

  let csv = 'Ticket Code,Full Name,Email,Roll Number,Department,Status,Registered At,Attended\n';
  for (const a of attendees) {
    csv += `"${a.ticket_code}","${a.full_name || ''}","${a.email}","${a.roll_number || ''}","${a.department || ''}","${a.status}","${a.registered_at}","${a.attended}"\n`;
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="attendees-${slugify(event.title)}.csv"`);
  res.status(200).send(csv);
}
