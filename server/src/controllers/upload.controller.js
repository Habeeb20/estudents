import crypto from 'node:crypto';
import Liveness from '../models/Liveness.js';
import { isCardLocked } from '../services/card.service.js';
import { buildUploadSignature } from '../services/upload.service.js';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/**
 * Issues a short-lived signed upload ticket so the browser can send the image straight to Cloudinary.
 * The server decides the folder, file name and allowed formats, so the client cannot choose them.
 */
export const createUploadSignature = asyncHandler(async (req, res) => {
  const { purpose, sessionId } = req.body;
  const userId = String(req.user._id);
  let publicId;

  if (purpose === 'profile_photo') {
    if (await isCardLocked(userId)) throw new ApiError(403, 'Your profile photo is locked because your ID card has been issued.');
    publicId = `${userId}_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
  } else {
    if (!sessionId) throw new ApiError(400, 'A liveness session is required');
    const session = await Liveness.findOne({ _id: sessionId, user: userId, status: 'pending' });
    if (!session || session.expiresAt < new Date()) {
      throw new ApiError(400, 'This verification session is no longer valid. Please start again.');
    }
    publicId = `${userId}_${session._id}`;
  }

  sendSuccess(res, { ...buildUploadSignature(purpose, publicId), cloudName: env.cloudinary.cloudName });
});
