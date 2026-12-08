import { Router } from 'express';
import {protect} from "../middleware/auth.js"
import { getEligibility, getOrder, listOrders, startCheckout, verifyCheckout } from '../controllers/shop.controller.js';

const router = Router();

router.use(protect);
router.get('/eligibility', getEligibility);
router.post('/checkout', startCheckout);
router.post('/checkout/verify', verifyCheckout);
router.get('/orders', listOrders);
router.get('/orders/:id', getOrder);

export default router;