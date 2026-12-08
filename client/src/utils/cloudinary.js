const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Uploads an image straight from the browser to Cloudinary (unsigned preset).
 * Resolves with { url, publicId }, which is what you send to your API.
 */
export function uploadToCloudinary(file, { folder, onProgress } = {}) {
  return new Promise((resolve, reject) => {
    if (!CLOUD || !PRESET) return reject(new Error('Image uploads are not configured yet.'));
    if (!ALLOWED.includes(file.type)) return reject(new Error('Use a JPG, PNG or WebP image.'));
    if (file.size > MAX_IMAGE_BYTES) return reject(new Error('Image must be 6MB or smaller.'));

    const body = new FormData();
    body.append('file', file);
    body.append('upload_preset', PRESET);
    if (folder) body.append('folder', folder);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) {
        resolve({ url: data.secure_url, publicId: data.public_id });
      } else {
        reject(new Error(data?.error?.message || 'Upload failed. Please try again.'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading. Check your connection.'));
    xhr.send(body);
  });
}