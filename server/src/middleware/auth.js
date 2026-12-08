import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(header.slice(7), env.jwt.accessSecret);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please sign in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact support.');
  }

  req.user = user;
  next();
});

/** Allows only the listed roles (e.g. restrictTo('admin')). Must run after protect. */
export const restrictTo = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new ApiError(403, 'You do not have permission to do this'));
