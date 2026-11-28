import { Router } from 'express';
import {
  getVenues,
  getVenueById,
  createVenue,
  updateVenue,
  getVenueSchedule,
  createVenueBlackout,
  deleteVenueBlackout,
} from '../controllers/venueController.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', getVenues);
router.get('/:id', getVenueById);
router.get('/:id/schedule', getVenueSchedule);
router.post('/', authenticateToken, requireRoles('venue_admin', 'super_admin'), createVenue);
router.put('/:id', authenticateToken, requireRoles('venue_admin', 'super_admin'), updateVenue);
router.post('/blackout', authenticateToken, requireRoles('venue_admin', 'super_admin'), createVenueBlackout);
router.delete('/blackout/:id', authenticateToken, requireRoles('venue_admin', 'super_admin'), deleteVenueBlackout);

export default router;
