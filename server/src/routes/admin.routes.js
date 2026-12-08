import { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import * as agents from '../controllers/admin.agents.controller.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminAgentStatusSchema, adminCancelCommissionSchema, adminCardStatusSchema, adminCommissionAmountSchema,
  adminCreateAgentSchema, adminPayoutSchema, adminStatusSchema,
} from '../validators/schemas.js';

const router = Router();
router.use(protect, restrictTo('admin')); // every admin route needs a valid token AND the admin role

router.get('/stats', admin.getStats);

router.get('/users', admin.listUsers);
router.get('/users/:id', admin.getUser);
router.patch('/users/:id/status', validate(adminStatusSchema), admin.setUserStatus);

router.get('/cards', admin.listCards);
router.patch('/cards/:id/status', validate(adminCardStatusSchema), admin.setCardStatus);

router.get('/payments', admin.listPayments);
router.post('/payments/:id/requery', admin.requeryPayment);

router.get('/liveness', admin.listLiveness);
router.get('/audit-logs', admin.listAuditLogs);

router.get('/agents', agents.listAgents);
router.post('/agents', validate(adminCreateAgentSchema), agents.createAgent);
router.get('/agents/:id', agents.getAgent);
router.patch('/agents/:id/status', validate(adminAgentStatusSchema), agents.setAgentStatus);
router.patch('/agents/:id/commission', validate(adminCommissionAmountSchema), agents.setAgentCommission);
router.post('/agents/:id/payouts', validate(adminPayoutSchema), agents.createPayout);
router.patch('/commissions/:id/cancel', validate(adminCancelCommissionSchema), agents.cancelCommission);

export default router;
