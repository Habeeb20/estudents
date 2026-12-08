import Agent from '../models/Agent.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/** Allows only users with an approved agent profile. Must run after protect. */
export const requireAgent = asyncHandler(async (req, _res, next) => {
  const agent = await Agent.findOne({ user: req.user._id });
  if (!agent || agent.status !== 'approved') throw new ApiError(403, 'Agent access is required');
  req.agent = agent;
  next();
});
