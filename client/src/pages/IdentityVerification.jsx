import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BadgeCheck, Fingerprint, Landmark, Lock, Plane, Vote } from 'lucide-react';
import { getErrorMessage } from '../api/client.js';
import { identityApi } from '../api/identity.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { formatDate } from '../utils/format.js';

const NIN = {
  type: 'nin',
  title: 'National Identification Number (NIN)',
  short: 'NIN',
  hint: 'Your 11-digit NIN',
  minLength: 11,
  maxLength: 11,
  digitsOnly: true,
  icon: Fingerprint,
};

const OTHERS = [
  { type: 'bvn', title: 'Bank Verification Number (BVN)', short: 'BVN', hint: 'Your 11-digit BVN', minLength: 11, maxLength: 11, digitsOnly: true, icon: Landmark },
  { type: 'voters_card', title: 'Voter’s card (PVC)', short: 'Voter’s card', hint: '19-character number (VIN) on your PVC', minLength: 19, maxLength: 19, digitsOnly: false, icon: Vote },
  { type: 'passport', title: 'International passport', short: 'Passport', hint: 'Passport number, e.g. A12345678', minLength: 8, maxLength: 9, digitsOnly: false, icon: Plane },
];

const BADGES = {
  verified: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  mismatch: 'bg-red-50 text-red-700 ring-red-200',
  failed: 'bg-red-50 text-red-700 ring-red-200',
  review: 'bg-amber-50 text-amber-700 ring-amber-200',
};
const BADGE_LABELS = { verified: 'Verified', mismatch: 'Details don’t match', failed: 'Not verified', review: 'Under review' };

function IdPanel({ config, record, onResult, primary = false }) {
  const { type, title, short, hint, minLength, maxLength, digitsOnly, icon: Icon } = config;
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const verified = record?.status === 'verified';

  const clean = (raw) =>
    (digitsOnly ? raw.replace(/\D/g, '') : raw.toUpperCase().replace(/[^A-Z0-9]/g, '')).slice(0, maxLength);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { verification } = await identityApi.verify({ type, number: value });
      onResult(verification);
      setValue('');
      if (verification.status === 'verified') toast.success(`${short} verified`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={`rounded-3xl bg-white p-6 ring-1 sm:p-8 ${primary ? 'ring-2 ring-brand-600/40' : 'ring-slate-200'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className={`grid shrink-0 place-items-center rounded-2xl ${primary ? 'size-12 bg-brand-600 text-white' : 'size-10 bg-slate-100 text-slate-600'}`}>
            <Icon className={primary ? 'size-6' : 'size-5'} />
          </span>
          <div>
            <h2 className={`font-bold ${primary ? 'text-lg' : 'text-base'}`}>{title}</h2>
            {primary && <p className="text-sm text-slate-500">Recommended for every student</p>}
          </div>
        </div>
        {record && (
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ring-1 ${BADGES[record.status]}`}>
            {BADGE_LABELS[record.status]}
          </span>
        )}
      </div>

      {verified ? (
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-400">{short}</dt>
            <dd className="mt-0.5 font-mono font-semibold tracking-wider">{record.maskedId}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Name on record</dt>
            <dd className="mt-0.5 font-semibold">{record.holder?.fullName || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Verified on</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-emerald-700">
              <BadgeCheck className="size-4" />
              {formatDate(record.verifiedAt)}
            </dd>
          </div>
        </dl>
      ) : (
        <form onSubmit={submit} className="mt-6">
          {record?.message && (
            <Alert tone={record.status === 'review' ? 'warning' : 'error'} className="mb-4">
              {record.message}
            </Alert>
          )}
          {error && (
            <Alert tone="error" className="mb-4">
              {error}
            </Alert>
          )}

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">{hint}</span>
            <input
              value={value}
              onChange={(event) => setValue(clean(event.target.value))}
              inputMode={digitsOnly ? 'numeric' : 'text'}
              autoComplete="off"
              spellCheck={false}
              maxLength={maxLength}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-base tracking-widest outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30"
            />
          </label>

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <Lock className="size-3.5" />
              We never store your full number
            </p>
            <Button type="submit" disabled={submitting || value.length < minLength}>
              {submitting ? 'Verifying…' : `Verify ${short}`}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function IdentityVerification() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    identityApi
      .status()
      .then((data) => setItems(data.items))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error && !items) return <Alert tone="error">{error}</Alert>;
  if (!items) return <Spinner />;

  const update = (record) => setItems((prev) => ({ ...prev, [record.type]: record }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Verify your identity</h1>
        <p className="mt-1.5 text-slate-500">
          We check your ID against the official records and make sure the name and date of birth match your profile.
        </p>
      </div>

      <IdPanel config={NIN} record={items.nin} onResult={update} primary />

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Other IDs (optional)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {OTHERS.map((config) => (
            <IdPanel key={config.type} config={config} record={items[config.type]} onResult={update} />
          ))}
        </div>
      </div>
    </div>
  );
}