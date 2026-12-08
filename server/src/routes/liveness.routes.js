import { Router } from 'express';
import * as liveness from '../controllers/liveness.controller.js';
import { protect } from '../middleware/auth.js';
import { livenessLimiter } from '../middleware/rateLimit.js';
import { uploadSingle } from '../middleware/upload.js';

const router = Router();
router.use(protect);

router.get('/status', liveness.getLivenessStatus);
router.post('/challenge', livenessLimiter, liveness.createChallenge);
router.post('/verify', livenessLimiter,  liveness.verifyLiveness);

export default router;
