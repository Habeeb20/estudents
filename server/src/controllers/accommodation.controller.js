import { getAccommodation, searchAccommodation } from '../services/accommodation.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v, fallback, min, max) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
};

export const listAccommodation = asyncHandler(async (req, res) => {
  const result = await searchAccommodation({
    q: text(req.query.q, 80),
    city: text(req.query.city, 40),
    bedrooms: int(req.query.bedrooms, 0, 0, 10),
    page: int(req.query.page, 1, 1, 1000),
    limit: int(req.query.limit, 12, 1, 30),
  });
  sendSuccess(res, result);
});

export const getAccommodationBySlug = asyncHandler(async (req, res) => {
  if (!/^[a-z0-9-]{1,200}$/i.test(req.params.slug)) throw new ApiError(404, 'Accommodation not found');
  sendSuccess(res, { property: await getAccommodation(req.params.slug) });
});

