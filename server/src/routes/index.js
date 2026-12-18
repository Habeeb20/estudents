import { Router } from 'express';
import authRoutes from './auth.routes.js';
import cardRoutes from './card.routes.js';
import adminRoutes from './admin.routes.js';
import agentRoutes from './agent.routes.js';
import livenessRoutes from './liveness.routes.js';
import paymentRoutes from './payment.routes.js';
import profileRoutes from './profile.routes.js';
import jobRoutes from './job.routes.js';
import uploadRoutes from './upload.routes.js';
import shopRoutes from './shop.routes.js';
import accommodationRoutes from './accommodation.routes.js';
import identityRoutes from './identity.routes.js';
import { loanRouter, loanAdminRouter } from './loan.routes.js';
const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, message: 'API is healthy' }));
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/liveness', livenessRoutes);
router.use('/payments', paymentRoutes);
router.use('/card', cardRoutes);
router.use('/uploads', uploadRoutes);
router.use('/jobs', jobRoutes);
router.use('/student-shop', shopRoutes)
router.use('/student-orders', shopRoutes)
router.use('/accommodation', accommodationRoutes); // accommodation routes are now part of job routes
router.use('/agent', agentRoutes);
router.use('/admin', adminRoutes);
router.use('/identity', identityRoutes);

router.use('/loans', loanRouter);
router.use('/admin/loans', loanAdminRouter);
export default router;

