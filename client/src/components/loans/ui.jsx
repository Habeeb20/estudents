import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, CheckCircle2, ExternalLink, FileUp, Loader2 } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';

export const inputClass = (error) =>
  `w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-brand-600/30 ${
    error ? 'border-red-400' : 'border-slate-200 focus:border-brand-600'
  }`;

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>
      )}
    </label>
  );
}

const BUTTONS = {
  primary: 'bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700',
  secondary: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
};

export function Btn({ variant = 'primary', loading = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${BUTTONS[variant]} ${className}`}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Section({ title, subtitle, done, children }) {
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${
            done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
          }`}
        >
          <Check className="size-3.5" />
        </span>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const STATUS = {
  draft: ['Draft', 'bg-slate-100 text-slate-600 ring-slate-200'],
  submitted: ['Under review', 'bg-amber-50 text-amber-700 ring-amber-200'],
  approved: ['Approved', 'bg-sky-50 text-sky-700 ring-sky-200'],
  rejected: ['Rejected', 'bg-red-50 text-red-700 ring-red-200'],
  disbursed: ['Active loan', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  repaid: ['Repaid', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  cancelled: ['Cancelled', 'bg-slate-100 text-slate-500 ring-slate-200'],
  pending: ['Pending', 'bg-amber-50 text-amber-700 ring-amber-200'],
  overdue: ['Overdue', 'bg-red-50 text-red-700 ring-red-200'],
};

export function Badge({ status }) {
  const [label, style] = STATUS[status] || [status, STATUS.draft[1]];
  return <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ring-1 ${style}`}>{label}</span>;
}

export function FileField({ label, hint, file, onUpload }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = async (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    if (chosen.size > 6 * 1024 * 1024) {
      toast.error('The file must be 6MB or smaller');
      return;
    }
    setBusy(true);
    try {
      await onUpload(chosen);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
        {file?.url && (
          <a href={file.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline">
            <CheckCircle2 className="size-3.5" />
            Uploaded · View
            <ExternalLink className="size-3" />
          </a>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={pick} className="hidden" />
      <Btn variant="secondary" loading={busy} onClick={() => inputRef.current?.click()}>
        <FileUp className="size-4" />
        {file?.url ? 'Replace' : 'Upload'}
      </Btn>
    </div>
  );
}

export function FilePreview({ file, label }) {
  if (!file?.url) return <span className="text-xs text-slate-400">Not uploaded</span>;
  const isPdf = file.format === 'pdf';
  return (
    <a href={file.url} target="_blank" rel="noreferrer" className="inline-block">
      {isPdf ? (
        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200">
          Open PDF <ExternalLink className="size-3" />
        </span>
      ) : (
        <img src={file.url} alt={label} className="h-28 rounded-xl object-cover ring-1 ring-slate-200" loading="lazy" />
      )}
    </a>
  );
}