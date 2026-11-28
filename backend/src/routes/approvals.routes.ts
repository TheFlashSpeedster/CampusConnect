import { Router } from 'express';
import {
  getPendingApprovals,
  submitApprovalDecision,
  getApprovalHistory,
} from '../controllers/approvalController.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/pending', authenticateToken, requireRoles('venue_admin', 'super_admin'), getPendingApprovals);
router.post('/:eventId/decision', authenticateToken, requireRoles('venue_admin', 'super_admin'), submitApprovalDecision);
router.get('/:eventId/history', authenticateToken, requireRoles('venue_admin', 'super_admin', 'organiser', 'club_admin'), getApprovalHistory);

export default router;
