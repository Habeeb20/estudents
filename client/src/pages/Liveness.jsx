import { useEffect, useState } from 'react';
import { BadgeCheck, Camera, RefreshCw, ScanFace } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import { livenessApi } from '../api/services.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Panel from '../components/ui/Panel.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { CHALLENGE_LABELS, useFaceLiveness } from '../hooks/useFaceLiveness.js';
import { formatDate } from '../utils/format.js';
import { uploadToCloudinary } from '../utils/cloudinary.js'; // adjust to wherever your upload util lives

export default function Liveness() {
  const { user, refreshProfile } = useAuth();
  const { videoRef, canvasRef, phase, step, hint, error: cameraError, start, reset } = useFaceLiveness();

  const [status, setStatus] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retaking, setRetaking] = useState(false);

  const loadStatus = async () => {
    try {
      setStatus(await livenessApi.status());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const begin = async () => {
    setError('');
    try {
      const session = await livenessApi.challenge();
      setChallenges(session.challenges);
      await start(session.challenges, async ({ blob, completed }) => {
        setSubmitting(true);
        try {
          // The canvas blob has no filename, so wrap it as a File for the upload validation.
          const selfieFile = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
          const { url, publicId } = await uploadToCloudinary(selfieFile, { folder: 'liveness' });

          await livenessApi.verify({ sessionId: session.sessionId, completed, selfieUrl: url, selfiePublicId: publicId });
          toast.success('Face verified');
          setRetaking(false);
          await Promise.all([loadStatus(), refreshProfile()]);
        } catch (err) {
          setError(getErrorMessage(err));
        } finally {
          setSubmitting(false);
          reset();
        }
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <Spinner />;

  const hasPhoto = Boolean(user.profilePhoto?.url);
  const camActive = phase === 'loading' || phase === 'running' || phase === 'captured';
  const showResult = status?.passed && !retaking && !camActive;
  const total = challenges.length;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Verify your face</h1>
        <p className="mt-1.5 text-slate-500">We confirm you’re a real person and that you match your profile photo. The capture becomes the photo on your student ID card.</p>
      </div>

      {!hasPhoto && (
        <Alert tone="warning" title="Add a profile photo first">
          We compare your live face with it. <Link to="/profile" className="font-semibold underline">Upload a photo</Link>
        </Alert>
      )}
      {status?.locked && <Alert tone="info">Your student ID card is issued, so your verification can’t be changed.</Alert>}
      {error && <Alert tone="error" title="Verification failed">{error}</Alert>}

      {showResult ? (
        <Panel>
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            {status.imageUrl && <img src={status.imageUrl} alt="Your verified capture" className="aspect-[3/4] w-32 rounded-2xl object-cover ring-1 ring-slate-200" />}
            <div className="flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"><BadgeCheck className="size-4" />Verified</span>
              <p className="mt-3 text-lg font-bold">{status.similarity}% match with your profile photo</p>
              <p className="mt-1 text-sm text-slate-500">Verified on {formatDate(status.verifiedAt)}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
                <Link to="/id-card"><Button>Continue to ID card</Button></Link>
                {!status.locked && <Button variant="secondary" icon={RefreshCw} onClick={() => { setRetaking(true); setError(''); }}>Retake</Button>}
              </div>
            </div>
          </div>
        </Panel>
      ) : (
        <Panel>
          <div className="relative mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-3xl bg-slate-900">
            <video ref={videoRef} playsInline muted className="size-full -scale-x-100 object-cover" />
            <canvas ref={canvasRef} className="hidden" />

            {camActive && (
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[82%] w-[54%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-[3px] border-white/80 shadow-[0_0_0_999px_rgba(15,23,42,0.6)]" />
            )}

            {!camActive && (
              <div className="absolute inset-0 grid place-items-center p-6 text-center text-slate-300">
                <div>
                  <ScanFace className="mx-auto size-12 text-brand-300" />
                  <p className="mt-3 text-sm">Your camera will open here</p>
                </div>
              </div>
            )}

            {camActive && (
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-slate-950/90 to-transparent px-4 pb-4 pt-10 text-center">
                <p className="text-base font-bold text-white">{submitting ? 'Checking your face…' : hint}</p>
                {total > 0 && (
                  <div className="mt-2 flex justify-center gap-1.5" aria-label="Progress">
                    {[...challenges, 'capture'].map((c, i) => (
                      <span key={c} className={`h-1.5 w-8 rounded-full ${i < step ? 'bg-emerald-400' : i === step ? 'bg-accent-400' : 'bg-white/25'}`} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {cameraError && <Alert tone="error" className="mt-4">{cameraError}</Alert>}

          {total > 0 && camActive && (
            <p className="mt-4 text-center text-sm text-slate-500">
              Next: {challenges.map((c) => CHALLENGE_LABELS[c].toLowerCase()).join(' → ')}, then look straight ahead.
            </p>
          )}

          <div className="mt-5 flex justify-center gap-3">
            {!camActive && !status?.locked && (
              <Button icon={Camera} onClick={begin} disabled={!hasPhoto}>{status?.passed ? 'Start again' : 'Start verification'}</Button>
            )}
            {camActive && !submitting && <Button variant="secondary" onClick={reset}>Cancel</Button>}
          </div>

          {!camActive && (
            <ul className="mx-auto mt-6 max-w-md space-y-1.5 text-sm text-slate-500">
              <li>• Sit in a well-lit place, with no hat or sunglasses.</li>
              <li>• You’ll be asked to do three quick actions, like blinking or smiling.</li>
              <li>• Then look straight ahead and hold still while we take your photo.</li>
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}