import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/services.js';
import { FilterSelect, PageHeader, Pager, PersonCell, PromptModal, ResponsiveTable, SearchInput, StatusBadge, Toolbar } from '../../components/admin/ui.jsx';
import Button from '../../components/ui/Button.jsx';
import { useDebounced, usePagedList } from '../../hooks/usePagedList.js';
import { formatDate, formatNaira } from '../../utils/format.js';

export default function AdminAgents() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const q = useDebounced(search);

  const { data, loading, error, reload } = usePagedList(adminApi.agents, { search: q || undefined, status: status || undefined, page });
  const reset = (setter) => (v) => { setter(v); setPage(1); };

  const columns = [
    { label: 'Agent', render: (a) => <PersonCell name={a.user?.name ?? 'Unknown'} email={a.user?.email} photoUrl={a.user?.photoUrl} sub={a.campus ?? a.user?.email} /> },
    { label: 'Code', render: (a) => (a.code ? <span className="font-mono text-xs font-bold tracking-widest text-brand-700">{a.code}</span> : <span className="text-slate-300">—</span>) },
    { label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { label: 'Referrals', render: (a) => <span className="font-semibold">{a.referrals}</span> },
    { label: 'To pay', render: (a) => <span className={a.pendingEarnings ? 'font-bold text-amber-700' : 'text-slate-400'}>{formatNaira(a.pendingEarnings)}</span> },
    { label: 'Paid out', render: (a) => <span className="text-slate-600">{formatNaira(a.paidEarnings)}</span> },
    { label: 'Applied', render: (a) => <span className="whitespace-nowrap text-slate-500">{formatDate(a.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Agents"
        description="Campus agents refer students and earn a commission for every ID card that gets paid for."
        action={<Button icon={UserPlus} onClick={() => setAdding(true)}>Add agent</Button>}
      />
      <Toolbar>
        <SearchInput value={search} onChange={reset(setSearch)} placeholder="Search name, email or referral code…" />
        <FilterSelect label="All statuses" value={status} onChange={reset(setStatus)} options={['pending', 'approved', 'rejected', 'suspended']} />
      </Toolbar>
      <ResponsiveTable columns={columns} rows={data?.items} loading={loading} error={error} onRowClick={(a) => navigate(`/admin/agents/${a.id}`)} empty="No agents yet. Students can apply from their dashboard, or you can add one directly." />
      <Pager data={data} loading={loading} onChange={setPage} />

      <PromptModal
        open={adding}
        title="Add an agent"
        description="The person must already have an account. They are approved immediately and receive a referral code."
        label="Email address"
        type="email"
        placeholder="agent@example.com"
        confirmLabel="Approve as agent"
        onConfirm={async (email) => {
          const res = await adminApi.createAgent({ email });
          toast.success(`Agent approved. Code: ${res.data.code}`);
          reload();
        }}
        onClose={() => setAdding(false)}
      />
    </div>
  );
}
