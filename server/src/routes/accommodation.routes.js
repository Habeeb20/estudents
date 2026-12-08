import { Router } from 'express';

import { getAccommodationBySlug, listAccommodation } from '../controllers/accommodation.controller.js';

const router = Router();

router.get('/', listAccommodation);
router.get('/:slug', getAccommodationBySlug);

export default router;
