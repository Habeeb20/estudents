// import { useState } from 'react';
// import { Lock, Mail } from 'lucide-react';
// import { Link, useLocation, useNavigate } from 'react-router-dom';
// import toast from 'react-hot-toast';
// import { getErrorMessage } from '../api/client.js';
// import Alert from '../components/ui/Alert.jsx';
// import Button from '../components/ui/Button.jsx';
// import Input from '../components/ui/Input.jsx';
// import { useAuth } from '../context/AuthContext.jsx';
// import { fieldErrors } from '../utils/errors.js';

// export default function Login() {
//   const { login } = useAuth();
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [form, setForm] = useState({ email: '', password: '' });
//   const [errors, setErrors] = useState({});
//   const [formError, setFormError] = useState('');
//   const [loading, setLoading] = useState(false);

//   const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

//   const submit = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setErrors({});
//     setFormError('');
//     try {
//       await login(form);
//       toast.success('Welcome back');
//       navigate(location.state?.from?.pathname ?? '/dashboard', { replace: true });
//     } catch (err) {
//       setErrors(fieldErrors(err));
//       setFormError(getErrorMessage(err));
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <>
//       <h2 className="text-2xl font-extrabold tracking-tight">Sign in</h2>
//       <p className="mt-1.5 text-sm text-slate-500">Continue to your student account.</p>

//       <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
//         {formError && !Object.keys(errors).length && <Alert tone="error">{formError}</Alert>}
//         <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} required />
//         <div>
//           <Input label="Password" type="password" icon={Lock} autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} error={errors.password} required />
//           <div className="mt-2 text-right">
//             <Link to="/forgot-password" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Forgot password?</Link>
//           </div>
//         </div>
//         <Button type="submit" loading={loading} className="w-full">Sign in</Button>
//       </form>

//       <p className="mt-8 text-center text-sm text-slate-500">
//         New here? <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">Create an account</Link>
//       </p>
//     </>
//   );
// }



import { useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fieldErrors } from '../utils/errors.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError('');
    try {
      const signedIn = await login(form);
      toast.success('Welcome back');
      navigate(signedIn.role === 'admin' ? '/admin' : (location.state?.from?.pathname ?? '/dashboard'), { replace: true });
    } catch (err) {
      if (err.response?.data?.details?.code === 'EMAIL_NOT_VERIFIED') {
        navigate('/verify-email', { state: { email: err.response.data.details.email ?? form.email, emailSent: true } });
        return;
      }
      setErrors(fieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 className="text-2xl font-extrabold tracking-tight">Sign in</h2>
      <p className="mt-1.5 text-sm text-slate-500">Continue to your student account.</p>

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        {formError && !Object.keys(errors).length && <Alert tone="error">{formError}</Alert>}
        <Input label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} required />
        <div>
          <Input label="Password" type="password" icon={Lock} autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} error={errors.password} required />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Forgot password?</Link>
          </div>
        </div>
        <Button type="submit" loading={loading} className="w-full">Sign in</Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        New here? <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">Create an account</Link>
      </p>
    </>
  );
}
