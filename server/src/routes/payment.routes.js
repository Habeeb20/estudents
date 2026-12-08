import { Router } from 'express';
import * as payment from '../controllers/payment.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Public: authenticated by Paystack's HMAC signature instead of a user token.
router.post('/webhook', payment.paystackWebhook);

router.use(protect);
router.get('/', payment.listPayments);
router.post('/initialize', payment.initializePayment);
router.get('/verify/:reference', payment.verifyPayment);

export default router;
