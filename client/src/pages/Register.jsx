// import { useState } from 'react';
// import { Lock, Mail, Phone, UserRound } from 'lucide-react';
// import { Link, useNavigate } from 'react-router-dom';
// import toast from 'react-hot-toast';
// import { getErrorMessage } from '../api/client.js';
// import Alert from '../components/ui/Alert.jsx';
// import Button from '../components/ui/Button.jsx';
// import Input from '../components/ui/Input.jsx';
// import { useAuth } from '../context/AuthContext.jsx';
// import { fieldErrors } from '../utils/errors.js';

// const initial = { firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '', consent: false };

// export default function Register() {
//   const { register } = useAuth();
//   const navigate = useNavigate();
//   const [form, setForm] = useState(initial);
//   const [errors, setErrors] = useState({});
//   const [formError, setFormError] = useState('');
//   const [loading, setLoading] = useState(false);

//   const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

//   const submit = async (e) => {
//     e.preventDefault();
//     setErrors({});
//     setFormError('');
//     if (form.password !== form.confirm) {
//       setErrors({ confirm: 'Passwords do not match' });
//       return;
//     }
//     setLoading(true);
//     try {
//       const { confirm, ...body } = form;
//       await register(body);
//       toast.success('Account created');
//       navigate('/dashboard', { replace: true });
//     } catch (err) {
//       const mapped = fieldErrors(err);
//       setErrors(mapped);
//       setFormError(Object.keys(mapped).length ? '' : getErrorMessage(err));
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <>
//       <h2 className="text-2xl font-extrabold tracking-tight">Create your account</h2>
//       <p className="mt-1.5 text-sm text-slate-500">It takes a minute. You’ll verify your face after setting up your profile.</p>

//       <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
//         {formError && <Alert tone="error">{formError}</Alert>}
//         <div className="grid gap-4 sm:grid-cols-2">
//           <Input label="First name" icon={UserRound} autoComplete="given-name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} required />
//           <Input label="Last name" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} required />
//         </div>
//         <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} required />
//         <Input label="Phone number" type="tel" icon={Phone} autoComplete="tel" placeholder="08012345678" value={form.phone} onChange={set('phone')} error={errors.phone} required />
//         <Input label="Password" type="password" icon={Lock} autoComplete="new-password" hint="At least 8 characters with upper, lower case and a number." value={form.password} onChange={set('password')} error={errors.password} required />
//         <Input label="Confirm password" type="password" icon={Lock} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} required />

//         <label className="flex gap-3 text-sm text-slate-600">
//           <input type="checkbox" checked={form.consent} onChange={set('consent')} className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-brand-600 focus:ring-brand-600" />
//           <span>
//             I agree to the terms and consent to my face being scanned and stored to verify my identity and print my student ID card.
//             {errors.consent && <span className="mt-1 block text-xs text-rose-600">{errors.consent}</span>}
//           </span>
//         </label>

//         <Button type="submit" loading={loading} className="w-full">Create account</Button>
//       </form>

//       <p className="mt-8 text-center text-sm text-slate-500">
//         Already registered? <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</Link>
//       </p>
//     </>
//   );
// }



import { useState } from 'react';
import { useEffect } from 'react';
import { Gift, Lock, Mail, Phone, UserRound } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fieldErrors } from '../utils/errors.js';

const initial = { firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '', referralCode: '', consent: false };

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const linkCode = (params.get('ref') ?? '').trim().toUpperCase();
  // A referral link (?ref=CODE) is remembered for the session, so the code survives browsing around.
  useEffect(() => {
    if (linkCode) sessionStorage.setItem('referral_code', linkCode);
  }, [linkCode]);
  const [form, setForm] = useState(() => ({ ...initial, referralCode: linkCode || sessionStorage.getItem('referral_code') || '' }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError('');
    if (form.password !== form.confirm) {
      setErrors({ confirm: 'Passwords do not match' });
      return;
    }
    setLoading(true);
    try {
      const { confirm, referralCode, ...rest } = form;
      const result = await register({ ...rest, ...(referralCode.trim() && { referralCode: referralCode.trim().toUpperCase() }) });
      sessionStorage.removeItem('referral_code');
      toast.success('Account created. Check your email for a code.');
      navigate('/verify-email', { replace: true, state: { email: result.email, emailSent: result.emailSent } });
    } catch (err) {
      const mapped = fieldErrors(err);
      setErrors(mapped);
      setFormError(Object.keys(mapped).length ? '' : getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 className="text-2xl font-extrabold tracking-tight">Create your account</h2>
      <p className="mt-1.5 text-sm text-slate-500">It takes a minute. You’ll verify your face after setting up your profile.</p>

      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {formError && <Alert tone="error">{formError}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" icon={UserRound} autoComplete="given-name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} required />
          <Input label="Last name" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} required />
        </div>
        <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} required />
        <Input label="Phone number" type="tel" icon={Phone} autoComplete="tel" placeholder="08012345678" value={form.phone} onChange={set('phone')} error={errors.phone} required />
        <Input label="Referral code (optional)" icon={Gift} placeholder="Code from a campus agent" maxLength={12} value={form.referralCode} onChange={(e) => setForm((f) => ({ ...f, referralCode: e.target.value.toUpperCase() }))} error={errors.referralCode} hint={linkCode && !errors.referralCode ? 'Applied from your invitation link.' : undefined} />
        <Input label="Password" type="password" icon={Lock} autoComplete="new-password" hint="At least 8 characters with upper, lower case and a number." value={form.password} onChange={set('password')} error={errors.password} required />
        <Input label="Confirm password" type="password" icon={Lock} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} required />

        <label className="flex gap-3 text-sm text-slate-600">
          <input type="checkbox" checked={form.consent} onChange={set('consent')} className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-brand-600 focus:ring-brand-600" />
          <span>
            I agree to the terms and consent to my face being scanned and stored to verify my identity and print my student ID card.
            {errors.consent && <span className="mt-1 block text-xs text-rose-600">{errors.consent}</span>}
          </span>
        </label>

        <Button type="submit" loading={loading} className="w-full">Create account</Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Already registered? <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</Link>
      </p>
    </>
  );
}
