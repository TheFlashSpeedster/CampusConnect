import { Response } from 'express';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';

export function getNotifications(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const db = getDb();

  const notifications = db.prepare(`
    SELECT * FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT 50
  `).all(userId);

  const unreadCount = (db.prepare(`
    SELECT COUNT(*) as cnt FROM notifications
    WHERE user_id = ? AND is_read = 0
  `).get(userId) as { cnt: number }).cnt;

  sendSuccess(res, {
    notifications,
    unreadCount,
  });
}

export function markAsRead(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const userId = req.user!.id;
  const db = getDb();

  db.prepare(`
    UPDATE notifications SET is_read = 1
    WHERE id = ? AND user_id = ?
  `).run(id, userId);

  sendSuccess(res, null, 'Notification marked as read');
}

export function markAllAsRead(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const db = getDb();

  db.prepare(`
    UPDATE notifications SET is_read = 1
    WHERE user_id = ?
  `).run(userId);

  sendSuccess(res, null, 'All notifications marked as read');
}

export function getPreferences(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const db = getDb();

  let prefs = db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(userId);
  if (!prefs) {
    db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(userId);
    prefs = db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(userId);
  }

  sendSuccess(res, prefs);
}

export function updatePreferences(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const db = getDb();
  const { emailNotifications, eventReminders, clubUpdates, clashAlerts } = req.body;

  db.prepare(`
    UPDATE notification_preferences
    SET email_notifications = COALESCE(?, email_notifications),
        event_reminders = COALESCE(?, event_reminders),
        club_updates = COALESCE(?, club_updates),
        clash_alerts = COALESCE(?, clash_alerts)
    WHERE user_id = ?
  `).run(
    emailNotifications !== undefined ? (emailNotifications ? 1 : 0) : null,
    eventReminders !== undefined ? (eventReminders ? 1 : 0) : null,
    clubUpdates !== undefined ? (clubUpdates ? 1 : 0) : null,
    clashAlerts !== undefined ? (clashAlerts ? 1 : 0) : null,
    userId
  );

  sendSuccess(res, null, 'Preferences updated successfully');
}
