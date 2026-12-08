import sharp from 'sharp';
import ApiError from './ApiError.js';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED = ['jpeg', 'png', 'webp'];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Identifies the real file type from its first bytes. Never trust file names or MIME types. */
export const detectImageType = (buf) => {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.subarray(0, 8).equals(PNG_SIGNATURE)) return 'png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null; // SVG, HTML, scripts, PDFs, executables, GIFs... all rejected
};

/**
 * 1. size cap   2. magic-byte check   3. full decode with sharp (must really be an image)
 * 4. re-encode as a clean JPEG, which strips metadata and any payload hidden in the file.
 * The returned buffer is the only thing the rest of the app ever touches.
 */
export const normalizeImage = async (buffer) => {
  if (!buffer?.length) throw new ApiError(400, 'The uploaded file is empty');
  if (buffer.length > MAX_IMAGE_BYTES) throw new ApiError(413, 'Image is too large (max 10MB)');

  const kind = detectImageType(buffer);
  if (!kind) throw new ApiError(400, 'Only genuine JPG, PNG or WebP images are allowed');

  try {
    const image = sharp(buffer, { limitInputPixels: 50_000_000, failOn: 'error' });
    const meta = await image.metadata();
    if (!ALLOWED.includes(meta.format) || meta.format !== kind) {
      throw new ApiError(400, 'The file content does not match an allowed image type');
    }
    if ((meta.width ?? 0) < 200 || (meta.height ?? 0) < 200) {
      throw new ApiError(422, 'The image is too small. Use at least 200 x 200 pixels.');
    }
    return await image
      .rotate()
      .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, 'The uploaded file is not a valid image');
  }
};
