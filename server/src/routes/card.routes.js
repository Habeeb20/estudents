import { Router } from 'express';
import { getCard, getUserByCardNumber } from '../controllers/card.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.get('/', protect, getCard);
router.get('/:cardNumber/user',  getUserByCardNumber);

export default router;



