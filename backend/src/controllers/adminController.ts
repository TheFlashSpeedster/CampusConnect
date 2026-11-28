import { Response } from 'express';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { recordAuditLog } from '../middleware/audit.js';

export function getOverview(_req: AuthenticatedRequest, res: Response): void {
  const db = getDb();

  const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const totalEvents = (db.prepare('SELECT COUNT(*) as c FROM events').get() as { c: number }).c;
  const approvedEvents = (db.prepare("SELECT COUNT(*) as c FROM events WHERE status = 'approved'").get() as { c: number }).c;
  const pendingApprovals = (db.prepare("SELECT COUNT(*) as c FROM events WHERE status = 'pending_approval'").get() as { c: number }).c;
  const totalClubs = (db.prepare('SELECT COUNT(*) as c FROM clubs').get() as { c: number }).c;
  const totalVenues = (db.prepare('SELECT COUNT(*) as c FROM venues').get() as { c: number }).c;
  const totalRegistrations = (db.prepare("SELECT COUNT(*) as c FROM event_registrations WHERE status = 'confirmed'").get() as { c: number }).c;
  const totalAttended = (db.prepare("SELECT COUNT(*) as c FROM event_registrations WHERE status = 'attended'").get() as { c: number }).c;
  const totalClashes = (db.prepare('SELECT COUNT(*) as c FROM event_conflicts').get() as { c: number }).c;

  sendSuccess(res, {
    totalUsers,
    totalEvents,
    approvedEvents,
    pendingApprovals,
    totalClubs,
    totalVenues,
    totalRegistrations,
    totalAttended,
    totalClashes,
  });
}

export function getUsers(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const { role, search, page = '1', limit = '20' } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * limitNum;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (role && role !== 'all') {
    conditions.push('u.role = ?');
    params.push(role);
  }

  if (search && search.trim()) {
    conditions.push('(u.email LIKE ? OR p.full_name LIKE ? OR p.roll_number LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total = (db.prepare(`
    SELECT COUNT(*) as c
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
    ${whereSql}
  `).get(...params) as { c: number }).c;

  const users = db.prepare(`
    SELECT u.id, u.email, u.role, u.is_verified, u.created_at,
           p.full_name, p.roll_number, p.department, p.year_of_study, p.phone, p.avatar_url
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
    ${whereSql}
    ORDER BY u.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limitNum, offset);

  sendSuccess(res, users, undefined, 200, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum),
  });
}

export function updateUserRole(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const { role } = req.body;
  const adminId = req.user!.id;
  const db = getDb();

  const validRoles = ['student', 'organiser', 'club_admin', 'venue_admin', 'super_admin'];
  if (!validRoles.includes(role)) {
    sendError(res, 'Invalid role specified', 400);
    return;
  }

  db.prepare('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(role, id);

  recordAuditLog(adminId, 'UPDATE_USER_ROLE', 'user', id, { newRole: role }, req.ip);
  sendSuccess(res, null, 'User role updated');
}

export function getAnalytics(_req: AuthenticatedRequest, res: Response): void {
  const db = getDb();

  // 1. Registrations over time (by date)
  const registrationsByDate = db.prepare(`
    SELECT DATE(registered_at) as date, COUNT(*) as count
    FROM event_registrations
    GROUP BY DATE(registered_at)
    ORDER BY date DESC
    LIMIT 14
  `).all();

  // 2. Category distribution
  const categoryStats = db.prepare(`
    SELECT cat.name, cat.color, COUNT(e.id) as event_count,
           COALESCE(SUM(sub.reg_count), 0) as total_registrations
    FROM event_categories cat
    LEFT JOIN events e ON cat.id = e.category_id AND e.status = 'approved'
    LEFT JOIN (
      SELECT event_id, COUNT(*) as reg_count FROM event_registrations WHERE status = 'confirmed' GROUP BY event_id
    ) sub ON e.id = sub.event_id
    GROUP BY cat.id
    ORDER BY event_count DESC
  `).all();

  // 3. Top clubs by registrations
  const topClubs = db.prepare(`
    SELECT c.name, c.logo_url, COUNT(DISTINCT e.id) as event_count,
           COUNT(r.id) as total_registrations
    FROM clubs c
    LEFT JOIN events e ON c.id = e.club_id AND e.status = 'approved'
    LEFT JOIN event_registrations r ON e.id = r.event_id AND r.status = 'confirmed'
    GROUP BY c.id
    ORDER BY total_registrations DESC
    LIMIT 6
  `).all();

  // 4. Venue utilization
  const venueStats = db.prepare(`
    SELECT v.name, v.building, v.capacity,
           COUNT(e.id) as event_count
    FROM venues v
    LEFT JOIN events e ON v.id = e.venue_id AND e.status = 'approved'
    GROUP BY v.id
    ORDER BY event_count DESC
  `).all();

  // 5. Clash statistics
  const clashStats = db.prepare(`
    SELECT conflict_type, severity, COUNT(*) as count
    FROM event_conflicts
    GROUP BY conflict_type, severity
  `).all();

  sendSuccess(res, {
    registrationsByDate,
    categoryStats,
    topClubs,
    venueStats,
    clashStats,
  });
}

export function getAuditLogs(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const { limit = '50' } = req.query as { limit?: string };

  const logs = db.prepare(`
    SELECT a.*, u.email, p.full_name
    FROM audit_logs a
    LEFT JOIN users u ON a.user_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    ORDER BY a.created_at DESC
    LIMIT ?
  `).all(parseInt(limit, 10) || 50);

  sendSuccess(res, logs);
}
