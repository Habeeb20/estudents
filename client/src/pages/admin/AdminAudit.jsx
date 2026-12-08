import { useState } from 'react';
import { adminApi } from '../../api/services.js';
import { FilterSelect, PageHeader, Pager, ResponsiveTable, Toolbar } from '../../components/admin/ui.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import { timeAgo } from '../../utils/format.js';

const GROUPS = [
  { value: 'user.', label: 'Students' }, { value: 'card.', label: 'Cards' }, { value: 'payment.', label: 'Payments' },
  { value: 'agent.', label: 'Agents' }, { value: 'commission.', label: 'Commissions' },
];

const tone = (action) => (/suspend|cancel|reject/.test(action) ? 'bg-rose-50 text-rose-700 ring-rose-200' : /view/.test(action) ? 'bg-slate-100 text-slate-600 ring-slate-200' : 'bg-brand-50 text-brand-700 ring-brand-200');

export default function AdminAudit() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error } = usePagedList(adminApi.auditLogs, { action: action || undefined, page });

  const columns = [
    { label: 'Action', render: (l) => <span className={`inline-flex rounded-full px-2.5 py-1 font-mono text-xs font-semibold ring-1 ring-inset ${tone(l.action)}`}>{l.action}</span> },
    { label: 'Admin', render: (l) => <span><span className="font-medium">{l.admin?.name ?? 'Unknown'}</span><span className="block text-xs text-slate-400">{l.admin?.email}</span></span> },
    { label: 'Target', render: (l) => <span className="text-slate-600">{l.targetLabel ?? l.targetId ?? '—'}<span className="block text-xs text-slate-400">{l.targetType}</span></span> },
    { label: 'Details', render: (l) => { const meta = Object.entries(l.meta ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== ''); return meta.length ? <span className="text-xs text-slate-500">{meta.map(([k, v]) => `${k}: ${v}`).join(' · ')}</span> : <span className="text-slate-300">—</span>; } },
    { label: 'When', render: (l) => <span className="whitespace-nowrap text-slate-500" title={new Date(l.createdAt).toLocaleString()}>{timeAgo(l.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader title="Audit log" description="A permanent record of what every admin did, including every time biometric images were opened." />
      <Toolbar><FilterSelect label="All actions" value={action} onChange={(v) => { setAction(v); setPage(1); }} options={GROUPS} /></Toolbar>
      <ResponsiveTable columns={columns} rows={data?.items} loading={loading} error={error} empty="No admin activity recorded yet." />
      <Pager data={data} loading={loading} onChange={setPage} />
    </div>
  );
}
