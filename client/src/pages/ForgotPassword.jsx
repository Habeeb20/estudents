import { useState } from 'react';
import { ArrowLeft, MailCheck, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../api/client.js';
import { authApi } from '../api/services.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><MailCheck className="size-7" /></span>
        <h2 className="mt-5 text-2xl font-extrabold tracking-tight">Check your email</h2>
        <p className="mt-2 text-sm text-slate-500">
          If an account exists for <span className="font-semibold text-slate-700">{email}</span>, we’ve sent a link to reset your password. It expires in 30 minutes.
        </p>
        <Link to="/login" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700"><ArrowLeft className="size-4" />Back to sign in</Link>
      </div>
    );
  }

  return (
    <>
      <h2 className="text-2xl font-extrabold tracking-tight">Forgot your password?</h2>
      <p className="mt-1.5 text-sm text-slate-500">Enter your email and we’ll send you a reset link.</p>
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" loading={loading} className="w-full">Send reset link</Button>
      </form>
      <Link to="/login" className="mt-8 flex items-center justify-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft className="size-4" />Back to sign in</Link>
    </>
  );
}
