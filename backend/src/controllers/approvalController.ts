import { Response } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { approvalDecisionSchema } from '../validators/index.js';
import { detectClashes } from '../services/clashDetectionService.js';
import { createNotification, notifyClubFollowers } from '../services/notificationService.js';
import { recordAuditLog } from '../middleware/audit.js';

export function getPendingApprovals(_req: AuthenticatedRequest, res: Response): void {
  const db = getDb();

  const pendingEvents = db.prepare(`
    SELECT e.*, c.name as club_name, c.logo_url as club_logo,
           cat.name as category_name, cat.color as category_color,
           v.name as venue_name, v.building as venue_building, v.capacity as venue_capacity,
           p.full_name as creator_name, u.email as creator_email
    FROM events e
    JOIN clubs c ON e.club_id = c.id
    JOIN event_categories cat ON e.category_id = cat.id
    LEFT JOIN venues v ON e.venue_id = v.id
    JOIN users u ON e.created_by = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE e.status = 'pending_approval'
    ORDER BY e.start_time ASC
  `).all() as any[];

  // Run live clash check for each pending event so venue admin sees instant conflict badges
  const eventsWithClashes = pendingEvents.map((ev) => {
    const clashReport = detectClashes({
      venueId: ev.venue_id,
      startTime: ev.start_time,
      endTime: ev.end_time,
      categoryId: ev.category_id,
      targetAudience: ev.target_audience,
      excludeEventId: ev.id,
    });

    return {
      ...ev,
      clashReport,
    };
  });

  sendSuccess(res, eventsWithClashes);
}

export function submitApprovalDecision(req: AuthenticatedRequest, res: Response): void {
  const { eventId } = req.params;
  const parsed = approvalDecisionSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const adminId = req.user!.id;
  const db = getDb();
  const { action, reason, notes } = parsed.data;

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as any;
  if (!event) {
    sendError(res, 'Event not found', 404);
    return;
  }

  db.transaction(() => {
    let newStatus = 'approved';
    if (action === 'rejected') newStatus = 'rejected';
    if (action === 'changes_requested') newStatus = 'changes_requested';

    db.prepare(`
      UPDATE events
      SET status = ?,
          approved_by = ?,
          approved_at = CURRENT_TIMESTAMP,
          rejection_reason = ?,
          approval_notes = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      newStatus,
      adminId,
      action === 'rejected' ? (reason || 'Not approved') : null,
      notes || null,
      eventId
    );

    // Record in approvals log
    db.prepare(`
      INSERT INTO event_approvals (id, event_id, action, actor_id, reason)
      VALUES (?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), eventId, action, adminId, reason || notes || null);
  })();

  // Notify creator
  const messageAction = action === 'approved' ? 'approved' : action === 'rejected' ? 'rejected' : 'flagged for changes';
  createNotification(
    event.created_by,
    `Event ${action.toUpperCase()}: ${event.title}`,
    `Your event "${event.title}" has been ${messageAction}.${reason ? ` Reason: ${reason}` : ''}`,
    'approval',
    `/events/${eventId}`
  );

  // If approved, notify followers of this club
  if (action === 'approved') {
    notifyClubFollowers(
      event.club_id,
      `New Event from Club: ${event.title}`,
      `A new event "${event.title}" was approved and is now open for registrations!`,
      `/events/${eventId}`
    );
  }

  recordAuditLog(adminId, `APPROVAL_${action.toUpperCase()}`, 'event', eventId, { title: event.title, action, reason }, req.ip);
  sendSuccess(res, null, `Event ${action} successfully`);
}

export function getApprovalHistory(req: AuthenticatedRequest, res: Response): void {
  const { eventId } = req.params;
  const db = getDb();

  const history = db.prepare(`
    SELECT a.*, p.full_name as actor_name, u.email as actor_email
    FROM event_approvals a
    JOIN users u ON a.actor_id = u.id
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE a.event_id = ?
    ORDER BY a.created_at DESC
  `).all(eventId);

  sendSuccess(res, history);
}
