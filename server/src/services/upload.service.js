import axios from 'axios';
import cloudinary from '../config/cloudinary.js';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { MAX_IMAGE_BYTES } from '../utils/image.js';

/** Where each kind of upload may live, and how it is delivered. */
export const UPLOAD_PURPOSES = Object.freeze({
  profile_photo: { folder: 'student-platform/profile-photos', type: 'upload' },
  liveness: { folder: 'student-platform/liveness', type: 'authenticated' }, // biometric: signed URLs only
});

// Cloudinary rejects any file whose real content is not one of these (SVG, HTML, PDF, JS... are refused).
const ALLOWED_FORMATS = 'jpg,png,webp';

/**
 * Signs the exact upload parameters. The browser cannot change folder, public_id,
 * type or allowed formats without invalidating the signature.
 */
export const buildUploadSignature = (purpose, publicId) => {
  const { folder, type } = UPLOAD_PURPOSES[purpose];
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder,
    public_id: publicId,
    timestamp: Math.round(Date.now() / 1000),
    type,
  };
  const signature = cloudinary.utils.api_sign_request(params, env.cloudinary.apiSecret);
  return {
    ...params,
    signature,
    apiKey: env.cloudinary.apiKey,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/upload`,
    resultPublicId: `${folder}/${publicId}`,
  };
};

const deliveryUrl = (publicId, type) =>
  cloudinary.url(publicId, {
    type,
    sign_url: type === 'authenticated',
    secure: true,
    resource_type: 'image',
  });

/** Downloads an uploaded image from Cloudinary (we only ever build the URL ourselves from a validated id). */
export const downloadImage = async (publicId, type) => {
  try {
    const res = await axios.get(deliveryUrl(publicId, type), {
      responseType: 'arraybuffer',
      timeout: 20000,
      maxContentLength: MAX_IMAGE_BYTES,
      maxBodyLength: MAX_IMAGE_BYTES,
      maxRedirects: 0,
    });
    return Buffer.from(res.data);
  } catch {
    throw new ApiError(400, 'We could not read the uploaded image. Please upload it again.');
  }
};

export const publicImageUrl = (publicId) =>
  cloudinary.url(publicId, { secure: true, resource_type: 'image', type: 'upload', fetch_format: 'auto', quality: 'auto' });

export const getSignedLivenessUrl = (publicId) =>
  publicId
    ? cloudinary.url(publicId, {
        type: 'authenticated',
        sign_url: true,
        secure: true,
        resource_type: 'image',
        format: 'jpg',
      })
    : null;

export const deleteImage = async (publicId, type = 'upload') => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { type, resource_type: 'image', invalidate: true });
  } catch (err) {
    console.error('Cloudinary delete failed:', err.message);
  }
};
