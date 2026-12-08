import { getJob, searchJobs } from '../services/jobs.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

const WORK_TYPES = ['Part-time', 'Remote', 'Internship', 'Temporary'];
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v, fallback, min, max) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
};

export const listJobs = asyncHandler(async (req, res) => {
  const workType = text(req.query.workType, 20);
  const result = await searchJobs({
    q: text(req.query.q, 80),
    workType: WORK_TYPES.includes(workType) ? workType : '',
    state: text(req.query.state, 40),
    page: int(req.query.page, 1, 1, 1000),
    limit: int(req.query.limit, 12, 1, 30),
  });

  sendSuccess(res, result);
});

export const getJobById = asyncHandler(async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) throw new ApiError(404, 'Job not found');
  sendSuccess(res, { job: await getJob(req.params.id) });
});
