import { v2 as cloudinary } from 'cloudinary';

/** Signed URL for a private (authenticated) image, such as a liveness capture. */
export function getSignedLivenessUrl(publicId) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return cloudinary.url(publicId, {
    resource_type: 'image',
    type: 'authenticated',
    sign_url: true,
    secure: true,
    format: 'jpg',
  });
}