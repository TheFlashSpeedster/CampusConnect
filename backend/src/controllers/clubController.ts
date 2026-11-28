import { Request, Response } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { clubSchema } from '../validators/index.js';
import { slugify } from '../utils/dateHelper.js';
import { recordAuditLog } from '../middleware/audit.js';

export function getClubs(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const userId = req.user?.id;

  const clubs = db.prepare(`
    SELECT c.*,
           (SELECT COUNT(*) FROM club_members m WHERE m.club_id = c.id) as member_count,
           (SELECT COUNT(*) FROM events e WHERE e.club_id = c.id AND e.status = 'approved') as event_count,
           (SELECT COUNT(*) FROM club_follows f WHERE f.club_id = c.id) as follower_count
           ${userId ? `, (SELECT 1 FROM club_follows f WHERE f.club_id = c.id AND f.user_id = '${userId}') as is_followed` : ', 0 as is_followed'}
    FROM clubs c
    ORDER BY follower_count DESC, c.name ASC
  `).all() as any[];

  sendSuccess(res, clubs.map((c) => ({ ...c, is_followed: Boolean(c.is_followed) })));
}

export function getClubById(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const userId = req.user?.id;
  const db = getDb();

  const club = db.prepare(`
    SELECT c.*, p.full_name as lead_name, u.email as lead_email,
           (SELECT COUNT(*) FROM club_members m WHERE m.club_id = c.id) as member_count,
           (SELECT COUNT(*) FROM club_follows f WHERE f.club_id = c.id) as follower_count
           ${userId ? `, (SELECT 1 FROM club_follows f WHERE f.club_id = c.id AND f.user_id = '${userId}') as is_followed` : ', 0 as is_followed'}
           ${userId ? `, (SELECT role FROM club_members m WHERE m.club_id = c.id AND m.user_id = '${userId}') as user_member_role` : ', NULL as user_member_role'}
    FROM clubs c
    LEFT JOIN users u ON c.lead_user_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE c.id = ? OR c.slug = ?
  `).get(id, id) as any;

  if (!club) {
    sendError(res, 'Club not found', 404);
    return;
  }

  // Active events for club
  const activeEvents = db.prepare(`
    SELECT e.*, cat.name as category_name, cat.color as category_color, v.name as venue_name,
           (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'confirmed') as registration_count
    FROM events e
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    WHERE e.club_id = ?
    ORDER BY e.start_time DESC
  `).all(club.id);

  // Members list
  const members = db.prepare(`
    SELECT m.role, m.joined_at, u.id as user_id, u.email, p.full_name, p.department, p.avatar_url
    FROM club_members m
    JOIN users u ON m.user_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE m.club_id = ?
    ORDER BY m.role ASC, m.joined_at ASC
  `).all(club.id);

  sendSuccess(res, {
    ...club,
    is_followed: Boolean(club.is_followed),
    events: activeEvents,
    members,
  });
}

export function createClub(req: AuthenticatedRequest, res: Response): void {
  const parsed = clubSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const db = getDb();
  const data = parsed.data;
  const clubId = crypto.randomUUID();
  const slug = slugify(data.name);

  db.transaction(() => {
    db.prepare(`
      INSERT INTO clubs (id, name, slug, description, category, logo_url, banner_url, contact_email, lead_user_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      clubId,
      data.name,
      slug,
      data.description || null,
      data.category,
      data.logoUrl || null,
      data.bannerUrl || null,
      data.contactEmail || null,
      data.leadUserId || userId,
      data.status || 'active'
    );

    // Add creator as club admin member
    db.prepare(`
      INSERT INTO club_members (club_id, user_id, role)
      VALUES (?, ?, 'admin')
    `).run(clubId, data.leadUserId || userId);
  })();

  recordAuditLog(userId, 'CREATE_CLUB', 'club', clubId, { name: data.name }, req.ip);
  sendSuccess(res, { id: clubId, slug }, 'Club created successfully', 201);
}

export function updateClub(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const parsed = clubSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const userRole = req.user!.role;
  const db = getDb();

  // Check permission
  const club = db.prepare('SELECT * FROM clubs WHERE id = ?').get(id) as any;
  if (!club) {
    sendError(res, 'Club not found', 404);
    return;
  }

  const isClubAdmin = db.prepare(`
    SELECT 1 FROM club_members WHERE club_id = ? AND user_id = ? AND role = 'admin'
  `).get(id, userId);

  if (userRole !== 'super_admin' && !isClubAdmin && club.lead_user_id !== userId) {
    sendError(res, 'You do not have permission to manage this club', 403);
    return;
  }

  const data = parsed.data;
  db.prepare(`
    UPDATE clubs
    SET name = COALESCE(?, name),
        description = COALESCE(?, description),
        category = COALESCE(?, category),
        logo_url = COALESCE(?, logo_url),
        banner_url = COALESCE(?, banner_url),
        contact_email = COALESCE(?, contact_email),
        lead_user_id = COALESCE(?, lead_user_id),
        status = COALESCE(?, status),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    data.name || null,
    data.description || null,
    data.category || null,
    data.logoUrl || null,
    data.bannerUrl || null,
    data.contactEmail || null,
    data.leadUserId || null,
    data.status || null,
    id
  );

  recordAuditLog(userId, 'UPDATE_CLUB', 'club', id, { name: club.name }, req.ip);
  sendSuccess(res, null, 'Club updated successfully');
}
