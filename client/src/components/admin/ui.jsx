import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import { initials } from '../../utils/format.js';

export function PageHeader({ title, description, action }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-slate-500">{description}</p>}
      </div>
      {action}
    </header>
  );
}

const TONES = {
  indigo: 'bg-brand-50 text-brand-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  sky: 'bg-sky-50 text-sky-600',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'indigo' }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon && <span className={`grid size-9 place-items-center rounded-lg ${TONES[tone]}`}><Icon className="size-[18px]" /></span>}
      </div>
      <p className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

const BADGES = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  passed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  verified: 'bg-sky-50 text-sky-700 ring-sky-200',
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  awaiting_liveness: 'bg-amber-50 text-amber-800 ring-amber-200',
  profile: 'bg-violet-50 text-violet-700 ring-violet-200',
  suspended: 'bg-rose-50 text-rose-700 ring-rose-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  failed: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
  expired: 'bg-slate-100 text-slate-600 ring-slate-200',
  abandoned: 'bg-slate-100 text-slate-600 ring-slate-200',
  registered: 'bg-slate-100 text-slate-600 ring-slate-200',
  student: 'bg-slate-100 text-slate-600 ring-slate-200',
  admin: 'bg-brand-50 text-brand-700 ring-brand-200',
};
const LABELS = { awaiting_liveness: 'Awaiting face check', not_issued: 'No card', profile: 'Profile done', paid: 'Paid' };

export function StatusBadge({ status }) {
  if (!status) return <span className="text-slate-400">None</span>;
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${BADGES[status] ?? BADGES.registered}`}>
      {LABELS[status] ?? status.replace(/_/g, ' ')}
    </span>
  );
}

export function Avatar({ name = '', src, className = 'size-9 text-xs' }) {
  return src ? (
    <img src={src} alt="" className={`${className} shrink-0 rounded-full object-cover ring-1 ring-slate-200`} />
  ) : (
    <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700`}>{initials(name)}</span>
  );
}

export function PersonCell({ name, email, photoUrl, sub }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={name} src={photoUrl} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-slate-900">{name}</p>
        <p className="truncate text-xs text-slate-500">{sub ?? email}</p>
      </div>
    </div>
  );
}

/** Table on md+ screens, stacked cards on phones. `columns[0]` is the card title on mobile. */
export function ResponsiveTable({ columns, rows, onRowClick, loading, error, empty = 'Nothing to show yet.' }) {
  if (error) return <Alert tone="error">{error}</Alert>;
  if (loading && !rows) return <Spinner />;
  if (!rows?.length) return <div className="rounded-2xl bg-white px-6 py-14 text-center text-sm text-slate-500 ring-1 ring-slate-200">{empty}</div>;

  const click = (row) => onRowClick && (() => onRowClick(row));
  const keyOf = (row, i) => row.id ?? i;

  return (
    <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      <div className="hidden overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>{columns.map((c) => <th key={c.label} scope="col" className={`px-4 py-3 ${c.className ?? ''}`}>{c.label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, i) => (
                <tr key={keyOf(row, i)} onClick={click(row)} className={onRowClick ? 'cursor-pointer transition hover:bg-brand-50/40' : ''}>
                  {columns.map((c) => <td key={c.label} className={`px-4 py-3.5 align-middle ${c.className ?? ''}`}>{c.render(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ul className="space-y-3 md:hidden">
        {rows.map((row, i) => (
          <li key={keyOf(row, i)} onClick={click(row)} className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${onRowClick ? 'cursor-pointer active:bg-slate-50' : ''}`}>
            <div className="mb-3">{columns[0].render(row)}</div>
            <dl className="space-y-2">
              {columns.slice(1).map((c) => (
                <div key={c.label} className="flex items-center justify-between gap-4 text-sm">
                  <dt className="text-slate-500">{c.label}</dt>
                  <dd className="min-w-0 text-right font-medium text-slate-900">{c.render(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Pager({ data, onChange, loading }) {
  if (!data || data.pages <= 1) return data ? <p className="mt-4 text-center text-xs text-slate-400">{data.total} {data.total === 1 ? 'result' : 'results'}</p> : null;
  return (
    <nav className="mt-5 flex items-center justify-between gap-3" aria-label="Pagination">
      <p className="hidden text-sm text-slate-500 sm:block">{data.total} results</p>
      <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
        <Button variant="secondary" icon={ChevronLeft} disabled={data.page <= 1 || loading} onClick={() => onChange(data.page - 1)}>Previous</Button>
        <span className="text-sm font-medium text-slate-500">Page {data.page} of {data.pages}</span>
        <Button variant="secondary" disabled={data.page >= data.pages || loading} onClick={() => onChange(data.page + 1)}>Next<ChevronRight className="size-4" /></Button>
      </div>
    </nav>
  );
}

export function Toolbar({ children }) {
  return <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>;
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="relative flex-1 sm:min-w-64">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="block w-full rounded-xl border-0 bg-white py-2.5 pl-10 pr-3 text-sm shadow-sm ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-brand-600"
      />
    </div>
  );
}

export function FilterSelect({ value, onChange, options, label }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="rounded-xl border-0 bg-white py-2.5 pl-3.5 pr-9 text-sm shadow-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-inset focus:ring-brand-600"
    >
      <option value="">{label}</option>
      {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o.replace(/_/g, ' ')}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

export function Card({ title, description, action, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="font-bold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Field({ label, children }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-semibold text-slate-900">{children}</dd>
    </div>
  );
}

/** Confirm dialog with an optional text/number input (used for reasons, emails, references, amounts). */
export function PromptModal({ open, title, description, label, placeholder, confirmLabel = 'Confirm', tone = 'primary', required = true, type = 'text', initialValue = '', onConfirm, onClose }) {
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      setError('');
      setBusy(false);
    }
  }, [open, initialValue]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (label && required && !String(value).trim()) {
      setError('This field is required');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onConfirm(String(value).trim());
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-slate-950/60 p-0 backdrop-blur-sm sm:place-items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} disabled={busy} className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close"><X className="size-4" /></button>
        </div>
        {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
        {label && (
          <div className="mt-5">
            <label htmlFor="prompt-input" className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
            {type === 'textarea' ? (
              <textarea id="prompt-input" autoFocus rows={3} value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} maxLength={300} className="block w-full rounded-xl border-0 py-2.5 text-sm shadow-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-inset focus:ring-brand-600" />
            ) : (
              <input id="prompt-input" autoFocus type={type} value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} className="block w-full rounded-xl border-0 py-2.5 text-sm shadow-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-inset focus:ring-brand-600" />
            )}
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant={tone} loading={busy}>{confirmLabel}</Button>
        </div>
      </form>
    </div>
  );
}

/** Dependency-free bar chart. `data` = [{ date, value }]. */
export function BarChart({ data, format = (v) => v, color = 'bg-brand-500', height = 140 }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }} role="img" aria-label={`Chart, total ${format(total)}`}>
        {data.map((d) => (
          <div key={d.date} className="group relative flex h-full flex-1 items-end">
            <div className={`w-full rounded-t ${d.value ? color : 'bg-slate-100'} transition group-hover:opacity-70`} style={{ height: `${Math.max(d.value ? 6 : 2, (d.value / max) * 100)}%` }} />
            <span className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white group-hover:block">
              {new Date(d.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}: {format(d.value)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-400">
        <span>{new Date(data[0].date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</span>
        <span className="font-semibold text-slate-600">{format(total)} in 30 days</span>
        <span>Today</span>
      </div>
    </div>
  );
}

export function Funnel({ steps }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => {
        const pct = Math.round((step.value / top) * 100);
        return (
          <li key={step.key ?? step.label}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">{step.label}</span>
              <span className="text-slate-500"><span className="font-bold text-slate-900">{step.value}</span> · {pct}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-linear-to-r from-brand-500 to-brand-700 transition-all duration-700" style={{ width: `${pct}%`, opacity: 1 - i * 0.12 }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
