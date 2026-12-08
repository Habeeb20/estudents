import User from '../models/User.js';
import StudentCard from '../models/StudentCard.js';
import Liveness from '../models/Liveness.js';
import { getOnboarding } from '../services/onboarding.service.js';
import { extractSingleFace } from '../services/face.service.js';
import { deleteImage, } from '../services/upload.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { normalizeImage } from '../utils/image.js';
import { sendSuccess } from '../utils/response.js';
import { clearRefreshCookie } from '../utils/cookies.js';
import { UPLOAD_PURPOSES, publicImageUrl } from '../services/upload.service.js';
import Agent from '../models/Agent.js';


// profile.controller.js
// 1) Remove the `uploadProfilePhoto` import (keep `deleteImage`).
// 2) Replace the old uploadPhoto with the code below.
// 3) In the route, drop the multer middleware: router.post('/photo', validate(photoSchema), uploadPhoto)
//    photoSchema = { url: string (https url), publicId: string }

const MAX_BYTES = 6 * 1024 * 1024;

// Only accept images that live in OUR Cloudinary account and in THIS user's folder.
const assertOwnCloudinaryAsset = (url, publicId, userId) => {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new ApiError(400, 'Invalid photo URL');
  }
  const validHost = parsed.protocol === 'https:' && parsed.hostname === 'res.cloudinary.com';
  const validPath = parsed.pathname.startsWith(`/${cloud}/image/upload/`) && parsed.pathname.includes(publicId);
  const ownsAsset = publicId.startsWith(`student-platform/profiles/${userId}/`);
  if (!validHost || !validPath || !ownsAsset) throw new ApiError(400, 'Invalid photo upload');
};

const downloadImage = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new ApiError(400, 'We could not read the uploaded photo. Please try again.');
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > MAX_BYTES) throw new ApiError(400, 'Photo must be 6MB or smaller');
  return buffer;
};

export const uploadPhoto = asyncHandler(async (req, res) => {
  const { url, publicId } = req.body;

console.log('BODY:', req.body, 'FILE:', req.file);
  assertOwnCloudinaryAsset(url, publicId, req.user._id);

  if (await isCardLocked(req.user._id)) {
    deleteImage(publicId); // don't leave orphaned uploads behind
    throw new ApiError(403, 'Your profile photo is locked because your student ID card has been issued.');
  }

  let descriptor;
  try {
    const buffer = await normalizeImage(await downloadImage(url));
    // Rejects when there is no face, several faces, or the face is too small.
    ({ descriptor } = await extractSingleFace(buffer, 'profile photo'));
  } catch (err) {
    deleteImage(publicId); // rejected photo: remove it from Cloudinary
    throw err;
  }

  const previousPublicId = req.user.profilePhoto?.publicId;

  req.user.profilePhoto = {
    url,
    publicId,
    uploadedAt: new Date(),
    descriptor,
  };
  await req.user.save();

  // A new photo invalidates earlier liveness checks: the face must be re-verified against it.
  await Liveness.updateMany(
    { user: req.user._id, status: { $in: ['passed', 'pending'] } },
    { $set: { status: 'expired' } },
  );
  if (previousPublicId && previousPublicId !== publicId) deleteImage(previousPublicId);

  sendSuccess(res, await profilePayload(req.user), 'Profile photo updated. Please verify your face next.');
});



const IDENTITY_FIELDS = [
  'firstName',
  'lastName',
  'institution',
  'department',
  'matricNumber',
  'level',
  'graduationYear',
  'dateOfBirth',
];

const isCardLocked = async (userId) => {
  const card = await StudentCard.findOne({ user: userId });
  return Boolean(card && card.status !== 'awaiting_liveness');
};

const profilePayload = async (user) => {
  const [onboarding, agent] = await Promise.all([
    getOnboarding(user),
    Agent.findOne({ user: user._id }).select('status code'),
  ]);
  return { user, onboarding, agent: agent ? { status: agent.status, code: agent.code ?? null } : null };
};

export const getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, await profilePayload(req.user));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (body.matricNumber) body.matricNumber = body.matricNumber.toUpperCase();

  if (IDENTITY_FIELDS.some((field) => field in body) && (await isCardLocked(req.user._id))) {
    throw new ApiError(403, 'Your student ID card has been issued, so identity details can no longer be changed. You can still update your phone number.');
  }

  Object.assign(req.user, body);
  await req.user.save();
  sendSuccess(res, await profilePayload(req.user), 'Profile updated');
});

export const savePhoto = asyncHandler(async (req, res) => {
  const { publicId } = req.body;
  const userId = String(req.user._id);
  const pattern = new RegExp(`^${UPLOAD_PURPOSES.profile_photo.folder}/${userId}_\\d+_[a-f0-9]{10}$`);
  if (!pattern.test(publicId)) throw new ApiError(400, 'Invalid image reference');

  let keep = false;
  try {
    if (await isCardLocked(userId)) {
      throw new ApiError(403, 'Your profile photo is locked because your student ID card has been issued.');
    }

    const raw = await downloadImage(publicId, UPLOAD_PURPOSES.profile_photo.type);
    const buffer = await normalizeImage(raw); // real image or rejected
    const { descriptor } = await extractSingleFace(buffer, 'profile photo'); // exactly one clear face

    const previousPublicId = req.user.profilePhoto?.publicId;
    req.user.profilePhoto = {
      url: publicImageUrl(publicId),
      publicId,
      uploadedAt: new Date(),
      descriptor,
    };
    await req.user.save();
    keep = true;

    // A new photo invalidates earlier liveness checks: the face must be re-verified against it.
    await Liveness.updateMany(
      { user: req.user._id, status: { $in: ['passed', 'pending'] } },
      { $set: { status: 'expired' } },
    );
    deleteImage(previousPublicId);

    sendSuccess(res, await profilePayload(req.user), 'Profile photo updated. Please verify your face next.');
  } finally {
    if (!keep) await deleteImage(publicId); // never leave rejected files in our Cloudinary account
  }
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  user.password = req.body.newPassword;
  user.refreshTokenHash = undefined;
  user.refreshTokenExpires = undefined;
  await user.save();
  clearRefreshCookie(res);
  sendSuccess(res, null, 'Password changed. Please sign in again.');
});
