import { Router } from 'express';
import * as agent from '../controllers/agent.controller.js';
import { requireAgent } from '../middleware/agent.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { agentApplySchema, agentBankSchema } from '../validators/schemas.js';

const router = Router();
router.use(protect);

// Any signed-in student can apply and check their application
router.get('/me', agent.getMyAgent);
router.post('/apply', validate(agentApplySchema), agent.applyAsAgent);

// Approved agents only
router.use(requireAgent);
router.get('/stats', agent.getAgentStats);
router.get('/referrals', agent.listReferrals);
router.get('/commissions', agent.listCommissions);
router.get('/payouts', agent.listPayouts);
router.put('/bank', validate(agentBankSchema), agent.updateBank);

export default router;
