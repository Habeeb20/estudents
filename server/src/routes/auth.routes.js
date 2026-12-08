import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), auth.register);
router.post('/login', authLimiter, validate(loginSchema), auth.login);
router.post('/verify-email', authLimiter, validate(verifyEmailSchema), auth.verifyEmail);
router.post('/resend-otp', authLimiter, validate(resendOtpSchema), auth.resendOtp);
router.post('/refresh', auth.refresh);
router.post('/logout', auth.logout);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), auth.forgotPassword);
router.post('/reset-password/:token', authLimiter, validate(resetPasswordSchema), auth.resetPassword);

export default router;
