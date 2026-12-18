// middleware/apiKeyAuth.js
import crypto from 'crypto';

export const apiKeyAuth = (req, res, next) => {
  const key = req.headers['x-api-key'];
  const expected = process.env.CARD_LOOKUP_API_KEY;

  if (!key || !expected) {
    return res.status(401).json({ message: 'API key required' });
  }

  const a = Buffer.from(String(key));
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ message: 'Invalid API key' });
  }

  next();
};