// Profile.jsx
// Add:  import { MAX_IMAGE_BYTES, uploadToCloudinary } from '../utils/cloudinary.js';
// Replace the whole PhotoPanel function with this one. The JSX below `upload` is unchanged
// except for the progress text on the upload button.

function PhotoPanel({ user, locked, applyProfile }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (picked.size > MAX_IMAGE_BYTES) {
      setError('Photo must be 6MB or smaller.');
      return;
    }
    setError('');
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const upload = async () => {
    setUploading(true);
    setProgress(0);
    setError('');
    try {
      // 1) browser -> Cloudinary
      const { url, publicId } = await uploadToCloudinary(file, {
        folder: `student-platform/profiles/${user._id ?? user.id}`,
        onProgress: setProgress,
      });
      // 2) send only the URL (and publicId) to our API
      applyProfile(await profileApi.uploadPhoto({ url, publicId }));
      toast.success('Photo saved. Next, verify your face.');
      setFile(null);
      setPreview(null);
    } catch (err) {
      setError(err?.response ? getErrorMessage(err) : err.message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  // ...rest of PhotoPanel (const shown = ..., return <Panel>...) stays the same.
  // Upload button label:  {uploading ? `Uploading ${progress}%` : 'Upload photo'}
}

// api/services.js:
//   uploadPhoto: ({ url, publicId }) => api.post('/profile/photo', { url, publicId }) ...same unwrap as before