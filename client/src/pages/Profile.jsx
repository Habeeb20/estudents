import { useEffect, useRef, useState } from 'react';
import { Camera, Lock as LockIcon, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import { profileApi } from '../api/services.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Input, { Select } from '../components/ui/Input.jsx';
import Panel from '../components/ui/Panel.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { MAX_IMAGE_BYTES, uploadToCloudinary } from '../utils/cloudinary.js';
import { fieldErrors } from '../utils/errors.js';
import { toDateInput } from '../utils/format.js';

const LEVELS = ['100', '200', '300', '400', '500', '600'];
const year = new Date().getFullYear();

const fromUser = (u) => ({
  firstName: u.firstName ?? '',
  lastName: u.lastName ?? '',
  phone: u.phone ?? '',
  institution: u.institution ?? '',
  department: u.department ?? '',
  matricNumber: u.matricNumber ?? '',
  level: u.level ?? '',
  graduationYear: u.graduationYear ?? '',
  dateOfBirth: toDateInput(u.dateOfBirth),
});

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
      e.target.value = '';
      return;
    }
    setError('');
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const upload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setError('');
    try {
      // 1) browser -> Cloudinary
      const { url, publicId } = await uploadToCloudinary(file, {
        folder: `student-platform/profiles/${user._id ?? user.id}`,
        onProgress: setProgress,
      });
      // 2) send only the URL and publicId to our API
      applyProfile(await profileApi.uploadPhoto({ url, publicId }));
      toast.success('Photo saved. Next, verify your face.');
      setFile(null);
      setPreview(null);
    } catch (err) {
      // API errors carry a response; Cloudinary/network errors are plain Errors.
      setError(err?.response ? getErrorMessage(err) : err.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const shown = preview ?? user.profilePhoto?.url;

  return (
    <Panel title="Profile photo" description="Used to confirm your live face check, so it must really be you.">
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div className="relative aspect-[3/4] w-36 shrink-0 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
          {shown ? (
            <img src={shown} alt="Your profile" className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-slate-400"><Camera className="size-8" /></div>
          )}
        </div>
        <div className="w-full flex-1">
          <ul className="space-y-1.5 text-sm text-slate-600">
            <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />Only you, facing the camera</li>
            <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />Good lighting, no sunglasses or heavy filters</li>
            <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />JPG, PNG or WebP, up to 6MB</li>
          </ul>
          {error && <Alert tone="error" className="mt-4">{error}</Alert>}
          {locked ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><LockIcon className="size-4" />Locked after your ID card was issued.</p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-3">
              <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} className="hidden" id="photo" />
              <Button variant="secondary" icon={Camera} disabled={uploading} onClick={() => inputRef.current?.click()}>
                {user.profilePhoto?.url ? 'Choose a new photo' : 'Choose photo'}
              </Button>
              {file && (
                <Button loading={uploading} onClick={upload}>
                  {uploading ? (progress < 100 ? `Uploading ${progress}%` : 'Checking photo…') : 'Upload photo'}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

export default function Profile() {
  const { user, applyProfile, onboarding } = useAuth();
  const [form, setForm] = useState(() => fromUser(user));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);

  const locked = onboarding?.steps?.find((s) => s.key === 'card')?.done ?? false;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      const body = locked
        ? { phone: form.phone }
        : Object.fromEntries(Object.entries(form).filter(([, v]) => v !== '' && v != null));
      const result = await profileApi.update(body);
      applyProfile(result);
      setForm(fromUser(result.user));
      toast.success('Profile saved');
    } catch (err) {
      const mapped = fieldErrors(err);
      setErrors(mapped);
      setFormError(Object.keys(mapped).length ? '' : getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwSaving(true);
    setPwErrors({});
    try {
      await profileApi.changePassword(pw);
      toast.success('Password changed. Please sign in again.');
      window.location.assign('/login');
    } catch (err) {
      const mapped = fieldErrors(err);
      setPwErrors(Object.keys(mapped).length ? mapped : { currentPassword: getErrorMessage(err) });
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Profile</h1>
        <p className="mt-1.5 text-slate-500">These details appear on your student ID card, so make sure they’re accurate.</p>
      </div>

      <PhotoPanel user={user} locked={locked} applyProfile={applyProfile} />

      <form onSubmit={save} noValidate>
        <Panel title="Student details" description={locked ? 'Your card has been issued, so only your phone number can be changed.' : undefined}>
          {formError && <Alert tone="error" className="mb-5">{formError}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="First name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} disabled={locked} />
            <Input label="Last name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} disabled={locked} />
            <Input label="Email" value={user.email} disabled hint="Email can’t be changed." />
            <Input label="Phone number" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
            <Input label="Institution" className="sm:col-span-2" placeholder="e.g. Obafemi Awolowo University" value={form.institution} onChange={set('institution')} error={errors.institution} disabled={locked} />
            <Input label="Department" value={form.department} onChange={set('department')} error={errors.department} disabled={locked} />
            <Input label="Matric number" value={form.matricNumber} onChange={set('matricNumber')} error={errors.matricNumber} disabled={locked} />
            <Select label="Level" value={form.level} onChange={set('level')} error={errors.level} disabled={locked}>
              <option value="">Select level</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l} level</option>)}
            </Select>
            <Select label="Expected graduation year" value={form.graduationYear} onChange={set('graduationYear')} error={errors.graduationYear} disabled={locked}>
              <option value="">Select year</option>
              {Array.from({ length: 9 }, (_, i) => year + i).map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
            <Input label="Date of birth" type="date" max={toDateInput(new Date())} value={form.dateOfBirth} onChange={set('dateOfBirth')} error={errors.dateOfBirth} disabled={locked} />
          </div>
          <div className="mt-6 flex justify-end">
            <Button type="submit" loading={saving}>Save changes</Button>
          </div>
        </Panel>
      </form>

      <form onSubmit={changePassword}>
        <Panel title="Password" description="You’ll be signed out on every device after changing it.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} error={pwErrors.currentPassword} />
            <Input label="New password" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} error={pwErrors.newPassword} />
          </div>
          <div className="mt-6 flex justify-end">
            <Button type="submit" variant="secondary" loading={pwSaving} disabled={!pw.currentPassword || !pw.newPassword}>Change password</Button>
          </div>
        </Panel>
      </form>
    </div>
  );
}