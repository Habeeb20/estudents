import { Router } from 'express';
import { protect } from '../middleware/auth.js'; // the middleware you already use to set req.user
import { getIdentityStatus, verifyId } from '../controllers/identity.controller.js';

const router = Router();

router.use(protect);
router.get('/', getIdentityStatus);
router.post('/verify', verifyId);

export default router;