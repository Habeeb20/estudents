import { Router } from 'express';
import * as profile from '../controllers/profile.controller.js';
import { protect } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/schemas.js';

const router = Router();
router.use(protect);

router.get('/', profile.getProfile);
router.patch('/', validate(updateProfileSchema), profile.updateProfile);

router.post('/photo',  profile.uploadPhoto);
router.patch('/password', validate(changePasswordSchema), profile.changePassword);

export default router;
