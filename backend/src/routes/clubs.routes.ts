import { Router } from 'express';
import {
  getClubs,
  getClubById,
  createClub,
  updateClub,
} from '../controllers/clubController.js';
import { authenticateToken, optionalAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, getClubs);
router.get('/:id', optionalAuth, getClubById);
router.post('/', authenticateToken, requireRoles('super_admin', 'club_admin'), createClub);
router.put('/:id', authenticateToken, updateClub);

export default router;
