import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../api/client.js';
import { authApi } from '../api/services.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const LENGTH = 6;
const COOLDOWN = 60;

const maskEmail = (email) => {
  const [name, domain] = email.split('@');
  return `${name.slice(0, 2)}${'•'.repeat(Math.max(1, name.length - 2))}@${domain}`;
};

function OtpInput({ value, onChange, onComplete, disabled, invalid }) {
  const refs = useRef([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? '');

  const focus = (i) => refs.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus();

  const update = (next) => {
    onChange(next);
    if (next.length === LENGTH) onComplete(next);
  };

  const handleChange = (i, raw) => {
    const typed = raw.replace(/\D/g, '');
    if (!typed) return;
    // Typing (or autofill) can deliver several digits at once
    const next = (value.slice(0, i) + typed).slice(0, LENGTH);
    update(next);
    focus(Math.min(next.length, LENGTH - 1));
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[i]) update(value.slice(0, i) + value.slice(i + 1));
      else if (i > 0) { update(value.slice(0, i - 1) + value.slice(i)); focus(i - 1); }
    } else if (e.key === 'ArrowLeft') focus(i - 1);
    else if (e.key === 'ArrowRight') focus(i + 1);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LENGTH);
    if (!pasted) return;
    update(pasted);
    focus(Math.min(pasted.length, LENGTH - 1));
  };

  return (
    <div className="flex justify-center gap-2 sm:gap-3" role="group" aria-label="6-digit verification code">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={LENGTH}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={invalid}
          autoFocus={i === 0}
          className={`size-12 rounded-xl border-0 bg-white text-center text-xl font-bold shadow-sm ring-1 ring-inset transition focus:ring-2 focus:ring-brand-600 disabled:opacity-60 sm:size-14 sm:text-2xl ${invalid ? 'ring-rose-400' : digit ? 'ring-brand-300' : 'ring-slate-200'}`}
        />
      ))}
    </div>
  );
}

export default function VerifyEmail() {
  const { verifyEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const email = location.state?.email ?? params.get('email') ?? '';

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(location.state?.emailSent === false ? 0 : COOLDOWN);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState(location.state?.emailSent === false ? 'We couldn’t send the email just now. Tap “Resend code” to try again.' : '');

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const submit = useCallback(
    async (code) => {
      setBusy(true);
      setError('');
      try {
        await verifyEmail({ email, otp: code });
        toast.success('Email verified. Welcome!');
        navigate('/dashboard', { replace: true });
      } catch (err) {
        if (err.response?.data?.details?.code === 'ALREADY_VERIFIED') {
          toast('Your email is already verified. Please sign in.');
          navigate('/login', { replace: true });
          return;
        }
        setError(getErrorMessage(err));
        setOtp('');
        setBusy(false);
      }
    },
    [email, verifyEmail, navigate],
  );

  const resend = async () => {
    setResending(true);
    setError('');
    setNotice('');
    try {
      const res = await authApi.resendOtp(email);
      if (res.data?.emailSent === false) setNotice('We couldn’t send the email just now. Please try again shortly.');
      else toast.success('A new code is on its way');
      setOtp('');
      setSeconds(COOLDOWN);
    } catch (err) {
      const wait = err.response?.data?.details?.retryAfter;
      if (wait) setSeconds(wait);
      setError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  if (!email) return <Navigate to="/register" replace />;

  return (
    <div className="text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><MailCheck className="size-7" /></span>
      <h2 className="mt-5 text-2xl font-extrabold tracking-tight">Verify your email</h2>
      <p className="mt-2 text-sm text-slate-500">
        We sent a 6-digit code to <span className="font-semibold text-slate-700">{maskEmail(email)}</span>. Enter it below. It expires in 10 minutes.
      </p>

      <div className="mt-8">
        <OtpInput value={otp} onChange={setOtp} onComplete={submit} disabled={busy} invalid={Boolean(error)} />
      </div>

      <div aria-live="polite" className="mt-5 space-y-3 text-left">
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="warning">{notice}</Alert>}
      </div>

      <Button className="mt-6 w-full" loading={busy} disabled={otp.length < LENGTH} onClick={() => submit(otp)}>Verify and continue</Button>

      <p className="mt-6 text-sm text-slate-500">
        Didn’t get it? Check your spam folder, or{' '}
        {seconds > 0 ? (
          <span className="font-semibold text-slate-400">resend in {seconds}s</span>
        ) : (
          <button onClick={resend} disabled={resending} className="font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50">{resending ? 'Sending…' : 'Resend code'}</button>
        )}
      </p>

      <Link to="/register" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />Use a different email</Link>
    </div>
  );
}
