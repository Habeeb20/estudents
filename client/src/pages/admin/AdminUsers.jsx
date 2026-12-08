import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/services.js';
import { FilterSelect, PageHeader, Pager, PersonCell, ResponsiveTable, SearchInput, StatusBadge, Toolbar } from '../../components/admin/ui.jsx';
import { useDebounced, usePagedList } from '../../hooks/usePagedList.js';
import { formatDate } from '../../utils/format.js';

export default function AdminUsers() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [card, setCard] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(search);

  const { data, loading, error } = usePagedList(adminApi.users, { search: q || undefined, status: status || undefined, card: card || undefined, page, role: 'student' });
  const reset = (setter) => (v) => { setter(v); setPage(1); };

  const columns = [
    { label: 'Student', render: (u) => <PersonCell name={`${u.firstName} ${u.lastName}`} email={u.email} photoUrl={u.photoUrl} /> },
    { label: 'School', render: (u) => <span className="text-slate-600">{u.institution ?? '—'}{u.matricNumber && <span className="block text-xs text-slate-400">{u.matricNumber}</span>}</span> },
    { label: 'Account', render: (u) => <StatusBadge status={u.status} /> },
    { label: 'ID card', render: (u) => (u.card ? <StatusBadge status={u.card.status} /> : <span className="text-slate-400">None</span>) },
    { label: 'Joined', render: (u) => <span className="whitespace-nowrap text-slate-500">{formatDate(u.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader title="Students" description="Search, review and manage student accounts." />
      <Toolbar>
        <SearchInput value={search} onChange={reset(setSearch)} placeholder="Search name, email, phone, matric number…" />
        <FilterSelect label="All accounts" value={status} onChange={reset(setStatus)} options={['active', 'suspended']} />
        <FilterSelect label="Any card state" value={card} onChange={reset(setCard)} options={[{ value: 'issued', label: 'Has a card' }, { value: 'none', label: 'No card yet' }]} />
      </Toolbar>
      <ResponsiveTable columns={columns} rows={data?.items} loading={loading} error={error} onRowClick={(u) => navigate(`/admin/users/${u.id}`)} empty="No students match your search." />
      <Pager data={data} loading={loading} onChange={setPage} />
    </div>
  );
}
