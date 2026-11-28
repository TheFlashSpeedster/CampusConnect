import crypto from 'crypto';
import { getDb } from '../db/connection.js';

export function recordAuditLog(
  userId: string | null | undefined,
  action: string,
  entityType: string,
  entityId?: string | null,
  details?: Record<string, unknown> | null,
  ipAddress?: string
): void {
  try {
    const db = getDb();
    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      userId || null,
      action,
      entityType,
      entityId || null,
      details ? JSON.stringify(details) : null,
      ipAddress || null
    );
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
