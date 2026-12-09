import { v2 as cloudinary } from 'cloudinary';
import ApiError from '../utils/ApiError.js';

let configured = false;
function configure() {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

const SIGNATURES = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46],
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
};

// The browser-reported type can be faked, so check the real file header too.
function looksValid(file) {
  if (file.mimetype === 'image/webp') {
    return file.buffer.length > 12 && file.buffer.toString('ascii', 0, 4) === 'RIFF' && file.buffer.toString('ascii', 8, 12) === 'WEBP';
  }
  const signature = SIGNATURES[file.mimetype];
  return Boolean(signature) && signature.every((byte, index) => file.buffer[index] === byte);
}

/** Uploads a multer file to Cloudinary as a private (authenticated) asset and returns only strings and numbers. */
export async function storeFile(file, folder) {
  if (!file?.buffer) throw new ApiError(400, 'Choose a file to upload');
  if (!looksValid(file)) throw new ApiError(400, 'That doesn’t look like a valid JPG, PNG, WebP or PDF file');
  configure();

  try {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'auto', type: 'authenticated', unique_filename: true, overwrite: false },
        (err, uploaded) => (err ? reject(err) : resolve(uploaded)),
      );
      stream.end(file.buffer);
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
    };
  } catch (err) {
    console.error('[cloudinary] upload failed:', err.message);
    throw new ApiError(502, 'We couldn’t upload that file. Please try again.');
  }
}

/** Best-effort cleanup of replaced or abandoned files. */
export function removeFiles(files) {
  configure();
  files
    .filter((file) => file?.publicId)
    .forEach((file) =>
      cloudinary.uploader
        .destroy(file.publicId, { type: 'authenticated', resource_type: file.resourceType || 'image' })
        .catch(() => {}),
    );
}