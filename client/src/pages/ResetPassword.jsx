import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import { authApi } from '../api/services.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { fieldErrors } from '../utils/errors.js';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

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
      await authApi.resetPassword(token, form.password);
      toast.success('Password updated. Please sign in.');
      navigate('/login', { replace: true });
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
      <h2 className="text-2xl font-extrabold tracking-tight">Set a new password</h2>
      <p className="mt-1.5 text-sm text-slate-500">Choose a strong password you haven’t used before.</p>
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        {formError && (
          <Alert tone="error">
            {formError} <Link to="/forgot-password" className="font-semibold underline">Request a new link</Link>
          </Alert>
        )}
        <Input label="New password" type="password" icon={Lock} autoComplete="new-password" hint="At least 8 characters with upper, lower case and a number." value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={errors.password} required />
        <Input label="Confirm new password" type="password" icon={Lock} autoComplete="new-password" value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} error={errors.confirm} required />
        <Button type="submit" loading={loading} className="w-full">Update password</Button>
      </form>
    </>
  );
}
