// import { Router } from 'express';
// import {protect} from "../middleware/auth.js"
// import { getEligibility, getOrder, listOrders, startCheckout, verifyCheckout } from '../controllers/shop.controller.js';

// const router = Router();

// router.use(protect);
// router.get('/eligibility', getEligibility);
// router.post('/checkout', startCheckout);
// router.post('/checkout/verify', verifyCheckout);
// router.get('/orders', listOrders);
// router.get('/orders/:id', getOrder);

// export default router;


import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  getEligibility,
  getOrder,
  listOrders,
  startCheckout,
  verifyCheckout,
  adminListOrders,
  adminGetOrder,
} from '../controllers/shop.controller.js';

const router = Router();

// Replace with your own admin middleware if you already have one.
const adminOnly = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(403).json({ success: false, message: 'Admins only' });

router.use(protect);

// student
router.get('/eligibility', getEligibility);
router.post('/checkout', startCheckout);
router.post('/checkout/verify', verifyCheckout);
router.get('/orders', listOrders);
router.get('/orders/:id', getOrder);

// admin
router.get('/admin/orders', adminOnly, adminListOrders);
router.get('/admin/orders/:id', adminOnly, adminGetOrder);

export default router;