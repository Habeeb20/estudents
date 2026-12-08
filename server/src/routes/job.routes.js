import { Router } from 'express';
import { getJobById, listJobs } from '../controllers/job.controller.js';
import { getAccommodationBySlug, listAccommodation } from '../controllers/accommodation.controller.js';

const router = Router();
router.get('/', listJobs);
router.get('/:id', getJobById);

export default router;
