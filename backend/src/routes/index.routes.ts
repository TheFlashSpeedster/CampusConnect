import { Router } from 'express';
import authRoutes from './auth.routes.js';
import eventRoutes from './events.routes.js';
import registrationRoutes from './registrations.routes.js';
import clubRoutes from './clubs.routes.js';
import venueRoutes from './venues.routes.js';
import calendarRoutes from './calendar.routes.js';
import approvalRoutes from './approvals.routes.js';
import notificationRoutes from './notifications.routes.js';
import adminRoutes from './admin.routes.js';
import designThinkingRoutes from './designThinking.routes.js';
import categoryRoutes from './categories.routes.js';
import uploadRoutes from './upload.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/events', eventRoutes);
router.use('/registrations', registrationRoutes);
router.use('/clubs', clubRoutes);
router.use('/venues', venueRoutes);
router.use('/calendar', calendarRoutes);
router.use('/approvals', approvalRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);
router.use('/design-thinking', designThinkingRoutes);
router.use('/categories', categoryRoutes);
router.use('/uploads', uploadRoutes);

export default router;
