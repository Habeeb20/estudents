import { useState } from 'react';
import { agentApi } from '../../api/services.js';
import { Avatar, PageHeader, Pager, ResponsiveTable, StatusBadge } from '../../components/admin/ui.jsx';
import { usePagedList } from '../../hooks/usePagedList.js';
import { formatDate } from '../../utils/format.js';

export default function AgentReferrals() {
  const [page, setPage] = useState(1);
  const { data, loading, error } = usePagedList(agentApi.referrals, { page });

  const columns = [
    { label: 'Student', render: (r) => <div className="flex items-center gap-3"><Avatar name={r.name} /><div><p className="font-semibold">{r.name}</p><p className="text-xs text-slate-500">{r.institution ?? 'School not added yet'}</p></div></div> },
    { label: 'Progress', render: (r) => <StatusBadge status={r.stage} /> },
    { label: 'Joined', render: (r) => <span className="whitespace-nowrap text-slate-500">{formatDate(r.joinedAt)}</span> },
  ];

  return (
    <div>
      <PageHeader title="My referrals" description="Students who signed up with your code. You earn when they reach “Paid”. For privacy, only first names are shown." />
      <ResponsiveTable columns={columns} rows={data?.items} loading={loading} error={error} empty="No referrals yet. Share your link to get started." />
      <Pager data={data} loading={loading} onChange={setPage} />
    </div>
  );
}
