import { useState } from 'react';
import { agentApi } from '../../api/services.js';
import { Card, FilterSelect, PageHeader, Pager, ResponsiveTable, StatusBadge, Toolbar } from '../../components/admin/ui.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import { formatDate, formatNaira } from '../../utils/format.js';

export default function AgentEarnings() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const list = usePagedList(agentApi.commissions, { status: status || undefined, page });
  const payouts = usePagedList(agentApi.payouts, { page: 1 });

  const columns = [
    { label: 'Student', render: (c) => <span className="font-semibold">{c.student}</span> },
    { label: 'Commission', render: (c) => <span className="font-bold">{formatNaira(c.amount)}</span> },
    { label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    { label: 'Earned', render: (c) => <span className="whitespace-nowrap text-slate-500">{formatDate(c.createdAt)}</span> },
    { label: 'Paid on', render: (c) => <span className="whitespace-nowrap text-slate-500">{c.paidAt ? formatDate(c.paidAt) : '—'}</span> },
  ];

  return (
    <div className="space-y-8">
      <div>
        <PageHeader title="Earnings" description="A commission is created when a student you referred pays for their ID card. Admins pay them out to your bank account." />
        <Toolbar><FilterSelect label="All commissions" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={['pending', 'paid', 'cancelled']} /></Toolbar>
        <ResponsiveTable columns={columns} rows={list.data?.items} loading={list.loading} error={list.error} empty="No commissions yet." />
        <Pager data={list.data} loading={list.loading} onChange={setPage} />
      </div>

      <Card title="Payout history">
        {payouts.data?.items.length ? (
          <ul className="divide-y divide-slate-100">
            {payouts.data.items.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0"><p className="font-semibold">{formatNaira(p.amount)}</p><p className="truncate text-xs text-slate-500">{formatDate(p.createdAt)} · {p.commissionCount} {p.commissionCount === 1 ? 'commission' : 'commissions'} · ref {p.reference}</p></div>
                <StatusBadge status="paid" />
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">You haven’t been paid out yet.</p>}
      </Card>
    </div>
  );
}
