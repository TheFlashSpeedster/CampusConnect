import { Router } from 'express';
import {
  getEvents,
  getDiscoveryFeed,
  getEventById,
  checkClashesEndpoint,
  createEvent,
  updateEvent,
  cancelEvent,
  toggleSaveEvent,
  getEventAttendees,
  markAttendance,
  exportAttendeesCsv,
} from '../controllers/eventController.js';
import { authenticateToken, optionalAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

// Public / optionally authenticated browsing
router.get('/', optionalAuth, getEvents);
router.get('/discovery', optionalAuth, getDiscoveryFeed);
router.post('/check-clashes', optionalAuth, checkClashesEndpoint);
router.get('/:id', optionalAuth, getEventById);

// Protected actions
router.post('/', authenticateToken, requireRoles('organiser', 'club_admin', 'venue_admin', 'super_admin'), createEvent);
router.put('/:id', authenticateToken, updateEvent);
router.delete('/:id', authenticateToken, cancelEvent);
router.post('/:id/save', authenticateToken, toggleSaveEvent);
router.get('/:id/attendees', authenticateToken, requireRoles('organiser', 'club_admin', 'venue_admin', 'super_admin'), getEventAttendees);
router.post('/:id/mark-attendance', authenticateToken, requireRoles('organiser', 'club_admin', 'venue_admin', 'super_admin'), markAttendance);
router.get('/:id/export', authenticateToken, requireRoles('organiser', 'club_admin', 'venue_admin', 'super_admin'), exportAttendeesCsv);

export default router;
