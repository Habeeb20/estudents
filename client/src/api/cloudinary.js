import axios from 'axios';
import { uploadApi } from './services.js';
import { userError } from '../utils/errors.js';

/**
 * Uploads an image straight from the browser to Cloudinary.
 * 1. Ask our API for a signed ticket (it fixes folder, file name and allowed formats).
 * 2. POST the file to Cloudinary with that ticket.
 * 3. Return the resulting public_id, the only thing our API needs to save.
 */
export async function uploadImage(blob, { purpose, sessionId, onProgress } = {}) {
  const ticket = await uploadApi.signature({ purpose, ...(sessionId && { sessionId }) });

  const form = new FormData();
  form.append('file', blob, 'image.jpg');
  form.append('api_key', ticket.apiKey);
  form.append('timestamp', ticket.timestamp);
  form.append('signature', ticket.signature);
  form.append('folder', ticket.folder);
  form.append('public_id', ticket.public_id);
  form.append('type', ticket.type);
  form.append('allowed_formats', ticket.allowed_formats);

  try {
    const { data } = await axios.post(ticket.uploadUrl, form, {
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    });
    return data.public_id;
  } catch (err) {
    const reason = err.response?.data?.error?.message;
    throw userError(reason ? `Upload rejected: ${reason}` : 'Image upload failed. Check your connection and try again.');
  }
}
