import { Router } from 'express';
import {
  registerForEvent,
  cancelEventRegistration,
  getMyRegistrations,
  getMySavedEvents,
} from '../controllers/registrationController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.post('/:eventId', authenticateToken, registerForEvent);
router.delete('/:eventId', authenticateToken, cancelEventRegistration);
router.get('/my/list', authenticateToken, getMyRegistrations);
router.get('/my/saved', authenticateToken, getMySavedEvents);

export default router;
