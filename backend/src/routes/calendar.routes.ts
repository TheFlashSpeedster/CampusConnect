import { Router } from 'express';
import { getCalendarEvents } from '../controllers/calendarController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();
router.get('/', optionalAuth, getCalendarEvents);

export default router;
