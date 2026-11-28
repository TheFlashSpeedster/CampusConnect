import { Router } from 'express';
import {
  getOverview,
  getUsers,
  updateUserRole,
  getAnalytics,
  getAuditLogs,
} from '../controllers/adminController.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/overview', authenticateToken, requireRoles('super_admin', 'venue_admin'), getOverview);
router.get('/users', authenticateToken, requireRoles('super_admin'), getUsers);
router.put('/users/:id/role', authenticateToken, requireRoles('super_admin'), updateUserRole);
router.get('/analytics', authenticateToken, requireRoles('super_admin', 'venue_admin'), getAnalytics);
router.get('/audit-logs', authenticateToken, requireRoles('super_admin'), getAuditLogs);

export default router;
