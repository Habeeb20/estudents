import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import Liveness from '../models/Liveness.js';
import StudentCard from '../models/StudentCard.js';
import User from '../models/User.js';
import { compareFaces, extractSingleFace } from '../services/face.service.js';
import { getSignedLivenessUrl,  } from '../services/upload.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { normalizeImage } from '../utils/image.js';
import { sendSuccess } from '../utils/response.js';

const CHALLENGE_POOL = ['blink', 'smile', 'turn_left', 'turn_right'];
const CHALLENGE_COUNT = 3;
const SESSION_TTL_MS = 3 * 60 * 1000;
const MIN_DURATION_MS = 3000; // a human cannot finish three actions faster than this
const MAX_FAILURES_PER_HOUR = 5;

const pickChallenges = () => {
  const pool = [...CHALLENGE_POOL];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, CHALLENGE_COUNT);
};

const assertCardNotLocked = async (userId) => {
  const card = await StudentCard.findOne({ user: userId });
  if (card && card.status !== 'awaiting_liveness') {
    throw new ApiError(409, 'Your student ID card has already been issued.');
  }
  return card;
};

const failSession = async (session, reason, status, message, details) => {
  session.status = 'failed';
  session.failureReason = reason;
  await session.save();
  throw new ApiError(status, message, details);
};

export const createChallenge = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+profilePhoto.descriptor');
  if (!user.profilePhoto?.descriptor?.length) {
    throw new ApiError(400, 'Upload a profile photo before verifying your face.');
  }
  await assertCardNotLocked(user._id);

  const recentFailures = await Liveness.countDocuments({
    user: user._id,
    status: 'failed',
    createdAt: { $gt: new Date(Date.now() - 60 * 60 * 1000) },
  });
  if (recentFailures >= MAX_FAILURES_PER_HOUR) {
    throw new ApiError(429, 'Too many failed verification attempts. Please try again in an hour.');
  }

  await Liveness.updateMany({ user: user._id, status: 'pending' }, { $set: { status: 'expired' } });
  const session = await Liveness.create({
    user: user._id,
    challenges: pickChallenges(),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });

  sendSuccess(res, {
    sessionId: session._id,
    challenges: session.challenges,
    expiresAt: session.expiresAt,
  });
});

const CLOUDINARY_PREFIX = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;

export const verifyLiveness = asyncHandler(async (req, res) => {
  const { sessionId, selfieUrl, selfiePublicId } = req.body;

  if (!mongoose.isValidObjectId(sessionId)) throw new ApiError(400, 'Invalid verification session');

  // The selfie must be an image on our own Cloudinary account, in the liveness folder.
  if (
    typeof selfieUrl !== 'string' ||
    typeof selfiePublicId !== 'string' ||
    !selfieUrl.startsWith(CLOUDINARY_PREFIX) ||
    !selfieUrl.includes(selfiePublicId) ||
    !selfiePublicId.startsWith('liveness/')
  ) {
    throw new ApiError(400, 'Invalid selfie upload');
  }

  let completed;
  try {
    completed = Array.isArray(req.body.completed) ? req.body.completed : JSON.parse(req.body.completed ?? '[]');
  } catch {
    throw new ApiError(400, 'Invalid challenge results');
  }

  const session = await Liveness.findOne({ _id: sessionId, user: req.user._id });
  if (!session || session.status !== 'pending') {
    throw new ApiError(400, 'This verification session is no longer valid. Please start again.');
  }
  if (session.expiresAt < new Date()) {
    session.status = 'expired';
    await session.save();
    throw new ApiError(410, 'Verification timed out. Please start again.');
  }
  if (Date.now() - session.createdAt.getTime() < MIN_DURATION_MS) {
    await failSession(session, 'too_fast', 400, 'Verification was completed too quickly. Please try again.');
  }
  if (JSON.stringify(completed) !== JSON.stringify(session.challenges)) {
    await failSession(session, 'challenge_mismatch', 400, 'Liveness challenges were not completed correctly.');
  }

  const card = await assertCardNotLocked(req.user._id);
  const user = await User.findById(req.user._id).select('+profilePhoto.descriptor');
  if (!user.profilePhoto?.descriptor?.length) {
    await failSession(session, 'no_profile_photo', 400, 'Upload a profile photo before verifying your face.');
  }

  // Pull the uploaded selfie back from Cloudinary for face analysis.
  let rawBuffer;
  try {
    const response = await fetch(selfieUrl);
    if (!response.ok) throw new Error(`Cloudinary responded ${response.status}`);
    rawBuffer = Buffer.from(await response.arrayBuffer());
  } catch {
    await failSession(session, 'fetch_failed', 400, 'We could not read your capture. Please try again.');
  }

  const buffer = await normalizeImage(rawBuffer);
  let selfie;
  try {
    selfie = await extractSingleFace(buffer, 'live capture');
  } catch (err) {
    await failSession(session, 'no_face', err.statusCode ?? 422, err.message);
  }

  const { distance, similarity, match } = compareFaces(user.profilePhoto.descriptor, selfie.descriptor);
  session.distance = distance;
  session.similarity = similarity;

  if (!match) {
    await failSession(
      session,
      'face_mismatch',
      422,
      'The face in your live capture does not match your profile photo. Upload a clear, recent photo of yourself and try again.',
      { similarity },
    );
  }

  // Already on Cloudinary, so no re-upload; just record the public id.
  session.status = 'passed';
  session.image = { publicId: selfiePublicId };
  session.completedAt = new Date();
  await session.save();

  // Payment was received before a capture existed: attach this one and activate the card.
  if (card?.status === 'awaiting_liveness') {
    card.liveness = session._id;
    card.status = 'active';
    await card.save();
  }

  sendSuccess(res, {
    liveness: {
      status: 'passed',
      similarity,
      verifiedAt: session.completedAt,
      imageUrl: getSignedLivenessUrl(selfiePublicId),
    },
  }, 'Face verified successfully');
});


export const getLivenessStatus = asyncHandler(async (req, res) => {
  const latest = await Liveness.findOne({ user: req.user._id, status: 'passed' }).sort({ completedAt: -1 });
  const card = await StudentCard.findOne({ user: req.user._id });
  sendSuccess(res, {
    passed: Boolean(latest),
    similarity: latest?.similarity ?? null,
    verifiedAt: latest?.completedAt ?? null,
    imageUrl: getSignedLivenessUrl(latest?.image?.publicId),
    locked: Boolean(card && card.status !== 'awaiting_liveness'),
    threshold: env.face.matchThreshold,
  });
});
