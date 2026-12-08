import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/client.js';
import { adminApi } from '../../api/services.js';
import { FilterSelect, PageHeader, Pager, PersonCell, ResponsiveTable, SearchInput, StatCard, StatusBadge, Toolbar } from '../../components/admin/ui.jsx';
import Button from '../../components/ui/Button.jsx';
import { useDebounced, usePagedList } from '../../hooks/usePagedList.js';
import { formatDate, formatNaira } from '../../utils/format.js';
import { Banknote } from 'lucide-react';

export default function AdminPayments() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [checking, setChecking] = useState('');
  const q = useDebounced(search);

  const { data, loading, error, reload } = usePagedList(adminApi.payments, { search: q || undefined, status: status || undefined, from: from || undefined, to: to || undefined, page });
  const reset = (setter) => (v) => { setter(v); setPage(1); };

  const requery = async (payment) => {
    setChecking(payment.id);
    try {
      const res = await adminApi.requeryPayment(payment.id);
      toast.success(res.data.cardIssued ? 'Payment confirmed and card issued' : `Paystack says: ${res.data.status}`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChecking('');
    }
  };

  const columns = [
    { label: 'Student', render: (p) => <Link to={`/admin/users/${p.user?.id}`} onClick={(e) => e.stopPropagation()}><PersonCell name={p.user?.name ?? 'Unknown'} email={p.user?.email} photoUrl={p.user?.photoUrl} /></Link> },
    { label: 'Reference', render: (p) => <span className="font-mono text-xs text-slate-500">{p.reference}</span> },
    { label: 'Amount', render: (p) => <span className="font-bold">{formatNaira(p.amount)}</span> },
    { label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { label: 'Date', render: (p) => <span className="whitespace-nowrap text-slate-500">{formatDate(p.paidAt ?? p.createdAt)}</span> },
    {
      label: 'Action',
      className: 'text-right',
      render: (p) => p.status === 'success'
        ? <span className="text-xs text-slate-400">Settled</span>
        : <Button variant="secondary" className="!px-3 !py-1.5" icon={RefreshCw} loading={checking === p.id} onClick={() => requery(p)}>Re-check</Button>,
    },
  ];

  return (
    <div>
      <PageHeader title="Payments" description="ID card payments from Paystack. If a payment was made but no card appeared, re-check it here." />
      {data && <div className="mb-5 grid gap-4 sm:max-w-xs"><StatCard label="Successful (current filter)" value={formatNaira(data.successfulTotal)} icon={Banknote} tone="emerald" /></div>}
      <Toolbar>
        <SearchInput value={search} onChange={reset(setSearch)} placeholder="Search reference or student…" />
        <FilterSelect label="All statuses" value={status} onChange={reset(setStatus)} options={['success', 'pending', 'failed', 'abandoned']} />
        <label className="flex items-center gap-2 text-sm text-slate-500">From<input type="date" value={from} onChange={(e) => reset(setFrom)(e.target.value)} className="rounded-xl border-0 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-200" /></label>
        <label className="flex items-center gap-2 text-sm text-slate-500">To<input type="date" value={to} onChange={(e) => reset(setTo)(e.target.value)} className="rounded-xl border-0 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-200" /></label>
      </Toolbar>
      <ResponsiveTable columns={columns} rows={data?.items} loading={loading} error={error} empty="No payments found." />
      <Pager data={data} loading={loading} onChange={setPage} />
    </div>
  );
}
