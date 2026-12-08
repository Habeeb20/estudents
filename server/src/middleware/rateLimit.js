import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message },
  });

export const apiLimiter = make(15 * 60 * 1000, 300, 'Too many requests. Please slow down.');
export const authLimiter = make(15 * 60 * 1000, 20, 'Too many attempts. Please try again in a few minutes.');
export const livenessLimiter = make(60 * 60 * 1000, 20, 'Too many verification attempts. Please try again later.');
export const uploadLimiter = make(60 * 60 * 1000, 30, 'Too many upload requests. Please try again later.');