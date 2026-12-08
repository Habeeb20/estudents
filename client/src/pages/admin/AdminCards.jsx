import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/services.js';
import { FilterSelect, PageHeader, Pager, PersonCell, PromptModal, ResponsiveTable, SearchInput, StatusBadge, Toolbar } from '../../components/admin/ui.jsx';
import Button from '../../components/ui/Button.jsx';
import { useDebounced, usePagedList } from '../../hooks/usePagedList.js';
import { formatCardNumber, formatDate } from '../../utils/format.js';

export default function AdminCards() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null); // { card, action: 'suspend' | 'reactivate' }
  const q = useDebounced(search);

  const { data, loading, error, reload } = usePagedList(adminApi.cards, { search: q || undefined, status: status || undefined, page });
  const reset = (setter) => (v) => { setter(v); setPage(1); };

  const columns = [
    { label: 'Holder', render: (c) => <Link to={`/admin/users/${c.user?.id}`} onClick={(e) => e.stopPropagation()}><PersonCell name={c.holder?.fullName ?? c.user?.name ?? 'Unknown'} photoUrl={c.user?.photoUrl} sub={c.holder?.institution} /></Link> },
    { label: 'Card number', render: (c) => <span className="font-mono text-xs tracking-wider text-slate-700">{formatCardNumber(c.cardNumber)}</span> },
    { label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    { label: 'Issued', render: (c) => <span className="whitespace-nowrap text-slate-500">{formatDate(c.issuedAt)}</span> },
    { label: 'Expires', render: (c) => <span className="whitespace-nowrap text-slate-500">{formatDate(c.expiresAt)}</span> },
    {
      label: 'Action',
      className: 'text-right',
      render: (c) =>
        c.status === 'suspended'
          ? <Button variant="secondary" className="!px-3 !py-1.5" onClick={(e) => { e.stopPropagation(); setTarget({ card: c, action: 'reactivate' }); }}>Reactivate</Button>
          : <Button variant="ghost" className="!px-3 !py-1.5 text-rose-600 hover:bg-rose-50" onClick={(e) => { e.stopPropagation(); setTarget({ card: c, action: 'suspend' }); }}>Suspend</Button>,
    },
  ];

  const suspend = target?.action === 'suspend';
  return (
    <div>
      <PageHeader title="ID cards" description="Every student ID card that has been issued." />
      <Toolbar>
        <SearchInput value={search} onChange={reset(setSearch)} placeholder="Search card number or student…" />
        <FilterSelect label="All statuses" value={status} onChange={reset(setStatus)} options={['active', 'awaiting_liveness', 'suspended', 'expired']} />
      </Toolbar>
      <ResponsiveTable columns={columns} rows={data?.items} loading={loading} error={error} empty="No cards found." />
      <Pager data={data} loading={loading} onChange={setPage} />

      <PromptModal
        open={Boolean(target)}
        title={suspend ? 'Suspend this ID card?' : 'Reactivate this ID card?'}
        description={target && `${target.card.holder?.fullName ?? ''} · ${formatCardNumber(target.card.cardNumber)}`}
        label={suspend ? 'Reason' : undefined}
        type="textarea"
        confirmLabel={suspend ? 'Suspend card' : 'Reactivate'}
        tone={suspend ? 'danger' : 'primary'}
        onConfirm={async (reason) => {
          await adminApi.setCardStatus(target.card.id, suspend ? { status: 'suspended', reason } : { status: 'active' });
          toast.success(suspend ? 'Card suspended' : 'Card reactivated');
          reload();
        }}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
