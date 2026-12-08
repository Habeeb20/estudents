import mongoose from 'mongoose';
import ApiError from './ApiError.js';

export const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const oneOf = (v, allowed) => (allowed.includes(v) ? v : '');
export const int = (v, fallback, min, max) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
};
export const paging = (q, defaultLimit = 20) => ({
  page: int(q.page, 1, 1, 100000),
  limit: int(q.limit, defaultLimit, 1, 100),
});
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const objectId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Not found');
  return id;
};
export const toNaira = (kobo) => Math.round((kobo ?? 0)) / 100;
export const pageResult = (items, total, { page, limit }) => ({
  items,
  total,
  page,
  pages: Math.max(1, Math.ceil(total / limit)),
});

/** Every search term must match at least one of the user's identifying fields. */
export const userSearchFilter = (search) => ({
  $and: search
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .map((term) => {
      const rx = new RegExp(escapeRegex(term), 'i');
      return { $or: [{ firstName: rx }, { lastName: rx }, { email: rx }, { phone: rx }, { matricNumber: rx }, { institution: rx }] };
    }),
});

export const maskedName = (u) => (u ? `${u.firstName} ${(u.lastName ?? '').slice(0, 1)}.`.trim() : 'Unknown');
