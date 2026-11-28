import { Request, Response } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { designThinkingRecordSchema } from '../validators/index.js';

export function getDesignThinkingRecords(req: Request, res: Response): void {
  const { category } = req.query as { category?: string };
  const db = getDb();

  const query = category
    ? 'SELECT * FROM design_thinking_records WHERE category = ? ORDER BY created_at ASC'
    : 'SELECT * FROM design_thinking_records ORDER BY category ASC, created_at ASC';

  const rows = db.prepare(query).all(...(category ? [category] : [])) as any[];

  sendSuccess(res, rows.map((r) => ({
    ...r,
    data: JSON.parse(r.data),
  })));
}

export function createDesignThinkingRecord(req: AuthenticatedRequest, res: Response): void {
  const parsed = designThinkingRecordSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user?.id || null;
  const db = getDb();
  const data = parsed.data;
  const id = crypto.randomUUID();

  db.prepare(`
    INSERT INTO design_thinking_records (id, category, title, participant_role, data, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, data.category, data.title, data.participantRole || null, JSON.stringify(data.data), userId);

  sendSuccess(res, { id }, 'Design thinking record saved', 201);
}
