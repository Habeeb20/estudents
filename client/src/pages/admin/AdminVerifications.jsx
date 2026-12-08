import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/services.js';
import { FilterSelect, PageHeader, Pager, PersonCell, ResponsiveTable, StatusBadge, Toolbar } from '../../components/admin/ui.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import { timeAgo } from '../../utils/format.js';
import { FAILURE_LABELS } from './AdminUserDetail.jsx';

function Similarity({ value }) {
  if (value === null) return <span className="text-slate-400">—</span>;
  const tone = value >= 50 ? 'bg-emerald-500' : value >= 35 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="flex items-center justify-end gap-2 md:justify-start">
      <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, value)}%` }} /></div>
      <span className="text-sm font-semibold tabular-nums">{value}%</span>
    </div>
  );
}

export default function AdminVerifications() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error } = usePagedList(adminApi.liveness, { status: status || undefined, page });

  const columns = [
    { label: 'Student', render: (a) => <Link to={`/admin/users/${a.user?.id}`}><PersonCell name={a.user?.name ?? 'Unknown'} email={a.user?.email} photoUrl={a.user?.photoUrl} /></Link> },
    { label: 'Result', render: (a) => <StatusBadge status={a.status} /> },
    { label: 'Match', render: (a) => <Similarity value={a.similarity} /> },
    { label: 'Details', render: (a) => <span className="text-xs text-slate-500">{a.failureReason ? FAILURE_LABELS[a.failureReason] ?? a.failureReason : a.challenges.join(' · ').replace(/_/g, ' ')}</span> },
    { label: 'When', render: (a) => <span className="whitespace-nowrap text-slate-500">{timeAgo(a.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader title="Face checks" description="Every liveness attempt and how closely the live face matched the profile photo. Images are only visible on a student’s page." />
      <Toolbar><FilterSelect label="All results" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={['passed', 'failed', 'expired', 'pending']} /></Toolbar>
      <ResponsiveTable columns={columns} rows={data?.items} loading={loading} error={error} empty="No face checks recorded yet." />
      <Pager data={data} loading={loading} onChange={setPage} />
    </div>
  );
}
