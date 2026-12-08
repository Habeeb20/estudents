import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Banknote, Check, Pencil, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { getErrorMessage } from '../../api/client.js';
import { adminApi } from '../../api/services.js';
import { Avatar, Card, Field, PromptModal, StatCard, StatusBadge } from '../../components/admin/ui.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { formatDate, formatNaira, timeAgo } from '../../utils/format.js';

export default function AdminAgentDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);

  const load = useCallback(() => {
    adminApi.agent(id).then(setDetail).catch((err) => setError(getErrorMessage(err)));
  }, [id]);
  useEffect(load, [load]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!detail) return <Spinner />;

  const { agent, referrals, commissions, payouts } = detail;
  const name = agent.user?.name ?? 'Unknown';

  const modals = {
    approve: { title: `Approve ${name}?`, description: agent.code ? undefined : 'A referral code is generated for them on approval.', confirmLabel: 'Approve', message: 'Agent approved', run: () => adminApi.setAgentStatus(id, { status: 'approved' }) },
    reject: { title: 'Reject this application?', label: 'Reason (shown to the applicant)', confirmLabel: 'Reject', tone: 'danger', message: 'Application rejected', run: (reason) => adminApi.setAgentStatus(id, { status: 'rejected', reason }) },
    suspend: { title: `Suspend ${name}?`, description: 'Their code stops working for new sign-ups and they earn no new commissions.', label: 'Reason', confirmLabel: 'Suspend', tone: 'danger', message: 'Agent suspended', run: (reason) => adminApi.setAgentStatus(id, { status: 'suspended', reason }) },
    commission: { title: 'Commission per paid card', description: `Platform default applies when this is blank. Current: ${formatNaira(agent.commissionPerCard)}.`, label: 'Amount in naira', type: 'number', required: false, initialValue: agent.customCommission ?? '', confirmLabel: 'Save', message: 'Commission updated', run: (v) => adminApi.setAgentCommission(id, v === '' ? null : Number(v)) },
    payout: { title: `Pay ${name} ${formatNaira(agent.pendingEarnings)}?`, description: 'Make the bank transfer first, then record it here. This marks every pending commission as paid.', label: 'Transfer reference or note', confirmLabel: 'Record payout', message: 'Payout recorded', run: (ref) => adminApi.payAgent(id, ref) },
  };
  const active = modal && (modal.startsWith('cancel:') ? {
    title: 'Cancel this commission?', description: 'Use this for suspected fraud or self-referral. It cannot be undone.', label: 'Reason', confirmLabel: 'Cancel commission', tone: 'danger', message: 'Commission cancelled',
    run: (reason) => adminApi.cancelCommission(modal.slice(7), reason),
  } : modals[modal]);

  return (
    <div className="space-y-6">
      <Link to="/admin/agents" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />All agents</Link>

      <section className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6 lg:flex-row lg:items-center">
        <Avatar name={name} src={agent.user?.photoUrl} className="size-20 text-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{name}</h1>
            <StatusBadge status={agent.status} />
            {agent.code && <span className="rounded-md bg-brand-50 px-2 py-1 font-mono text-xs font-bold tracking-widest text-brand-700">{agent.code}</span>}
          </div>
          <p className="mt-1 text-slate-500">{agent.user?.email} · {agent.user?.phone}</p>
          <p className="mt-1 text-xs text-slate-400">Applied {formatDate(agent.createdAt)}{agent.approvedAt && ` · Approved ${formatDate(agent.approvedAt)}`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['pending', 'rejected', 'suspended'].includes(agent.status) && <Button icon={Check} onClick={() => setModal('approve')}>{agent.status === 'pending' ? 'Approve' : 'Reinstate'}</Button>}
          {agent.status === 'pending' && <Button variant="danger" icon={X} onClick={() => setModal('reject')}>Reject</Button>}
          {agent.status === 'approved' && <Button variant="danger" onClick={() => setModal('suspend')}>Suspend</Button>}
        </div>
      </section>

      {agent.statusReason && <Alert tone={agent.status === 'approved' ? 'info' : 'warning'} title={`Note on ${agent.status} status`}>{agent.statusReason}</Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Referred students" value={agent.referrals} />
        <StatCard label="Waiting to be paid" value={formatNaira(agent.pendingEarnings)} tone="amber" icon={Banknote} />
        <StatCard label="Paid out so far" value={formatNaira(agent.paidEarnings)} tone="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Application">
          <dl className="grid grid-cols-2 gap-4">
            <Field label="Campus">{agent.campus}</Field>
            <Field label="Commission per card">{formatNaira(agent.commissionPerCard)}{agent.customCommission !== null ? ' (custom)' : ' (default)'}</Field>
          </dl>
          {agent.motivation && <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">“{agent.motivation}”</p>}
          <Button variant="secondary" icon={Pencil} className="mt-4" onClick={() => setModal('commission')}>Change commission</Button>
        </Card>

        <Card title="Payout details" description="Pay these details, then record the payout.">
          {agent.bank ? (
            <dl className="grid grid-cols-2 gap-4">
              <Field label="Bank">{agent.bank.bankName}</Field>
              <Field label="Account number"><span className="font-mono">{agent.bank.accountNumber}</span></Field>
              <Field label="Account name">{agent.bank.accountName}</Field>
            </dl>
          ) : <p className="text-sm text-slate-500">The agent has not added bank details yet.</p>}
          <Button className="mt-4" icon={Banknote} disabled={!agent.pendingEarnings || !agent.bank} onClick={() => setModal('payout')}>
            {agent.pendingEarnings ? `Record payout of ${formatNaira(agent.pendingEarnings)}` : 'Nothing to pay'}
          </Button>
        </Card>
      </div>

      <Card title="Commissions" description="One per referred student who paid for a card.">
        {commissions.length ? (
          <ul className="divide-y divide-slate-100">
            {commissions.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0"><p className="font-medium">{c.student}</p><p className="text-xs text-slate-400">{formatDate(c.createdAt)}{c.cancelReason && ` · ${c.cancelReason}`}</p></div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={c.status} /><span className="w-20 text-right text-sm font-bold">{formatNaira(c.amount)}</span>
                  {c.status === 'pending' && <button onClick={() => setModal(`cancel:${c.id}`)} className="text-xs font-semibold text-rose-600 hover:underline">Cancel</button>}
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No commissions yet.</p>}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recent referrals">
          {referrals.length ? (
            <ul className="divide-y divide-slate-100">
              {referrals.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <Link to={`/admin/users/${r.id}`} className="min-w-0"><p className="truncate font-medium hover:text-brand-600">{r.name}</p><p className="truncate text-xs text-slate-400">{r.institution ?? r.email} · {timeAgo(r.joinedAt)}</p></Link>
                  <StatusBadge status={r.stage} />
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No referrals yet.</p>}
        </Card>
        <Card title="Payout history">
          {payouts.length ? (
            <ul className="divide-y divide-slate-100">
              {payouts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0"><p className="truncate font-mono text-xs text-slate-500">{p.reference}</p><p className="text-xs text-slate-400">{formatDate(p.createdAt)} · {p.commissionCount} {p.commissionCount === 1 ? 'commission' : 'commissions'}</p></div>
                  <span className="text-sm font-bold">{formatNaira(p.amount)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No payouts yet.</p>}
        </Card>
      </div>

      <PromptModal
        open={Boolean(active)}
        title={active?.title}
        description={active?.description}
        label={active?.label}
        type={active?.type ?? 'textarea'}
        required={active?.required ?? true}
        initialValue={active?.initialValue ?? ''}
        confirmLabel={active?.confirmLabel}
        tone={active?.tone}
        onConfirm={async (value) => { await active.run(value); toast.success(active.message); load(); }}
        onClose={() => setModal(null)}
      />
    </div>
  );
}
