import { Router } from 'express';
import { createUploadSignature } from '../controllers/upload.controller.js';
import { protect } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { uploadSignatureSchema } from '../validators/schemas.js';

const router = Router();
router.post('/signature', protect, uploadLimiter, validate(uploadSignatureSchema), createUploadSignature);

export default router;
