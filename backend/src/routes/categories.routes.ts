import { Router, Request, Response } from 'express';
import { getDb } from '../db/connection.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const db = getDb();
  const categories = db.prepare(`
    SELECT c.*,
           (SELECT COUNT(*) FROM events e WHERE e.category_id = c.id AND e.status = 'approved') as event_count
    FROM event_categories c
    ORDER BY c.name ASC
  `).all();
  sendSuccess(res, categories);
});

export default router;
