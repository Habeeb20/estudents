import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/client.js';
import { loansAdminApi } from '../../api/loans.js';
import Spinner from '../../components/ui/Spinner.jsx';
import RefundCard from '../../components/loans/RefundCard.jsx';
import { Badge, Btn, Field, inputClass } from '../../components/loans/ui.jsx';
import { naira } from '../../components/student-shop/utils.js';
import { formatDate } from '../../utils/format.js';
import AdminApplicationDetail from './AdminApplicationDetail.jsx';

const STATUSES = ['', 'submitted', 'approved', 'disbursed', 'repaid', 'rejected', 'draft'];

/* ---------- applications ---------- */
function ApplicationsTab({ onOpen }) {
  const [status, setStatus] = useState('submitted');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => {
    loansAdminApi.applications({ status, q: query, page }).then(setData).catch((err) => toast.error(getErrorMessage(err)));
  }, [status, query, page]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${inputClass(false)} max-w-48`}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}
        </select>
        <form onSubmit={(e) => { e.preventDefault(); setQuery(q); setPage(1); }} className="flex flex-1 gap-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search student name, email or matric number" className={inputClass(false)} />
          <Btn type="submit" variant="secondary">Search</Btn>
        </form>
      </div>

      {!data ? <Spinner /> : (
        <>
          <ul className="divide-y divide-slate-100 rounded-3xl bg-white ring-1 ring-slate-200">
            {data.applications.length === 0 && <li className="p-8 text-center text-slate-500">No applications found.</li>}
            {data.applications.map((app) => (
              <li key={app.id}>
                <button type="button" onClick={() => onOpen(app.id)} className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="font-bold">{app.studentName} <span className="font-normal text-slate-500">· {app.matricNumber}</span></p>
                    <p className="truncate text-sm text-slate-500">{app.institution} · {app.loanName} · {naira(app.amount)} · {formatDate(app.submittedAt || app.createdAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {app.status === 'submitted' && app.schoolCheck === 'confirmed' && <Badge status="approved" />}
                    <Badge status={app.isOverdue ? 'overdue' : app.status} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">{data.total} application(s)</span>
            <div className="flex gap-2">
              <Btn variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Btn>
              <Btn variant="secondary" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</Btn>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- loan products ---------- */
const EMPTY = {
  name: '', description: '', institutionTypes: [], minAmount: '', maxAmount: '', interestPercent: 0,
  accessPeriod: 'session', requirePreviousRepaid: true, repaymentMonths: 6, applicationFee: 10000,
  repaymentAccount: { bankName: '', accountNumber: '', accountName: '' }, status: 'active',
};

function ProductForm({ types, initial, onDone, onCancel }) {
  const [form, setForm] = useState(initial || EMPTY);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setAccount = (key) => (e) => setForm((f) => ({ ...f, repaymentAccount: { ...f.repaymentAccount, [key]: e.target.value } }));

  const toggleType = (id) =>
    setForm((f) => ({ ...f, institutionTypes: f.institutionTypes.includes(id) ? f.institutionTypes.filter((t) => t !== id) : [...f.institutionTypes, id] }));

  const useFeeRange = () => {
    const picked = types.filter((t) => form.institutionTypes.includes(t.id));
    if (!picked.length) return toast.error('Pick at least one institution type first');
    setForm((f) => ({ ...f, minAmount: Math.min(...picked.map((t) => t.min)), maxAmount: Math.max(...picked.map((t) => t.max)) }));
    return undefined;
  };

  const save = async () => {
    setSaving(true);
    try {
      const body = { ...form, minAmount: Number(form.minAmount), maxAmount: Number(form.maxAmount), interestPercent: Number(form.interestPercent), repaymentMonths: Number(form.repaymentMonths), applicationFee: Number(form.applicationFee) };
      if (initial?.id) await loansAdminApi.updateProduct(initial.id, body);
      else await loansAdminApi.createProduct(body);
      toast.success('Loan saved');
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 rounded-3xl bg-white p-6 ring-1 ring-slate-200">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Loan name"><input value={form.name} onChange={set('name')} className={inputClass(false)} /></Field>
        <Field label="Description"><input value={form.description} onChange={set('description')} className={inputClass(false)} /></Field>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Which institutions is this loan for?</p>
        <div className="grid max-h-64 gap-2 overflow-y-auto rounded-2xl border border-slate-200 p-3 sm:grid-cols-2">
          {types.map((t) => (
            <label key={t.id} className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={form.institutionTypes.includes(t.id)} onChange={() => toggleType(t.id)} className="mt-0.5 size-4" />
              <span>{t.name}<span className="block text-xs text-slate-400">Typical fees {naira(t.min)} – {naira(t.max)} a session</span></span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Minimum amount (₦)"><input type="number" value={form.minAmount} onChange={set('minAmount')} className={inputClass(false)} /></Field>
        <Field label="Maximum amount (₦)"><input type="number" value={form.maxAmount} onChange={set('maxAmount')} className={inputClass(false)} /></Field>
        <div className="flex items-end"><Btn variant="secondary" onClick={useFeeRange}>Use the fee range</Btn></div>
        <Field label="Interest (% flat)"><input type="number" value={form.interestPercent} onChange={set('interestPercent')} className={inputClass(false)} /></Field>
        <Field label="Repay within (months after payout)"><input type="number" value={form.repaymentMonths} onChange={set('repaymentMonths')} className={inputClass(false)} /></Field>
        <Field label="Application fee (₦)"><input type="number" value={form.applicationFee} onChange={set('applicationFee')} className={inputClass(false)} /></Field>
        <Field label="Students can take this loan">
          <select value={form.accessPeriod} onChange={set('accessPeriod')} className={inputClass(false)}>
            <option value="semester">Once per semester</option>
            <option value="yearly">Once per year</option>
            <option value="session">Once per academic session</option>
          </select>
        </Field>
        <Field label="Previous loan rule">
          <select value={String(form.requirePreviousRepaid)} onChange={(e) => setForm((f) => ({ ...f, requirePreviousRepaid: e.target.value === 'true' }))} className={inputClass(false)}>
            <option value="true">Only after the previous loan is repaid</option>
            <option value="false">Can hold more than one loan</option>
          </select>
        </Field>
        <Field label="Status">
          <select value={form.status} onChange={set('status')} className={inputClass(false)}>
            <option value="active">Open for applications</option>
            <option value="paused">Paused</option>
          </select>
        </Field>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Account students repay into</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <input value={form.repaymentAccount.bankName} onChange={setAccount('bankName')} placeholder="Bank name" className={inputClass(false)} />
          <input value={form.repaymentAccount.accountNumber} onChange={(e) => setAccount('accountNumber')({ target: { value: e.target.value.replace(/\D/g, '').slice(0, 10) } })} placeholder="Account number" className={inputClass(false)} />
          <input value={form.repaymentAccount.accountName} onChange={setAccount('accountName')} placeholder="Account name" className={inputClass(false)} />
        </div>
      </div>

      <div className="flex gap-3">
        <Btn loading={saving} onClick={save}>Save loan</Btn>
        <Btn variant="secondary" onClick={onCancel}>Cancel</Btn>
      </div>
    </div>
  );
}

function ProductsTab() {
  const [products, setProducts] = useState(null);
  const [types, setTypes] = useState([]);
  const [editing, setEditing] = useState(null); // null | 'new' | product

  const load = useCallback(async () => {
    const [list, institution] = await Promise.all([loansAdminApi.products(), loansAdminApi.institutionTypes()]);
    setProducts(list.products);
    setTypes(institution.types);
  }, []);
  useEffect(() => { load().catch((err) => toast.error(getErrorMessage(err))); }, [load]);

  if (!products) return <Spinner />;
  if (editing) {
    return <ProductForm types={types} initial={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />;
  }

  return (
    <div className="space-y-4">
      <Btn onClick={() => setEditing('new')}>Create a loan</Btn>
      <ul className="divide-y divide-slate-100 rounded-3xl bg-white ring-1 ring-slate-200">
        {products.length === 0 && <li className="p-8 text-center text-slate-500">No loans yet.</li>}
        {products.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-4 p-5">
            <div className="min-w-0">
              <p className="font-bold">{p.name} <span className="ml-1 text-xs font-semibold text-slate-400">{p.status}</span></p>
              <p className="truncate text-sm text-slate-500">
                {naira(p.minAmount)} – {naira(p.maxAmount)} · {p.interestPercent}% · {p.repaymentMonths} month(s) · once per {p.accessPeriod === 'yearly' ? 'year' : p.accessPeriod} · {p.requirePreviousRepaid ? 'one loan at a time' : 'multiple loans allowed'}
              </p>
              <p className="truncate text-xs text-slate-400">{p.institutionTypeNames.join(', ')}</p>
            </div>
            <Btn variant="secondary" onClick={() => setEditing(p)}>Edit</Btn>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- refunds ---------- */
function RefundsTab() {
  const [status, setStatus] = useState('pending');
  const [refunds, setRefunds] = useState(null);
  const load = useCallback(() => loansAdminApi.refunds({ status }).then((r) => setRefunds(r.refunds)).catch((err) => toast.error(getErrorMessage(err))), [status]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputClass(false)} max-w-48`}>
        <option value="pending">Waiting for approval</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
      </select>
      {!refunds ? <Spinner /> : refunds.length === 0 ? (
        <p className="rounded-3xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">Nothing here.</p>
      ) : (
        refunds.map((refund) => <RefundCard key={refund.id} refund={refund} onChanged={load} />)
      )}
    </div>
  );
}

/* ---------- page ---------- */
const TABS = [['applications', 'Applications'], ['products', 'Loans'], ['refunds', 'Repayments']];

export default function AdminLoans() {
  const [tab, setTab] = useState('applications');
  const [openId, setOpenId] = useState(null);

  if (openId) return <AdminApplicationDetail id={openId} onBack={() => setOpenId(null)} />;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Loan management</h1>
      <div className="flex gap-2">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'applications' && <ApplicationsTab onOpen={setOpenId} />}
      {tab === 'products' && <ProductsTab />}
      {tab === 'refunds' && <RefundsTab />}
    </div>
  );
}