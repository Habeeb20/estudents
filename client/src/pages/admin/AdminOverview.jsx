import { useEffect, useState } from 'react';
import { AlertTriangle, Banknote, CreditCard, Handshake, ScanFace, TrendingUp, Users, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/client.js';
import { adminApi } from '../../api/services.js';
import { BarChart, Card, Funnel, PageHeader, PersonCell, StatCard } from '../../components/admin/ui.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { formatDate, formatNaira, timeAgo } from '../../utils/format.js';

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi.stats().then(setStats).catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!stats) return <Spinner label="Loading dashboard…" />;

  const { totals: t, liveness } = stats;
  const checks = liveness.passed + liveness.failed;
  const passRate = checks ? Math.round((liveness.passed / checks) * 100) : null;
  const attention = [
    t.agentsPending > 0 && { to: '/admin/agents?status=pending', text: `${t.agentsPending} agent ${t.agentsPending === 1 ? 'application' : 'applications'} waiting for review` },
    t.awaitingCards > 0 && { to: '/admin/cards?status=awaiting_liveness', text: `${t.awaitingCards} paid ${t.awaitingCards === 1 ? 'card is' : 'cards are'} waiting for a face check` },
    t.commissionsPending > 0 && { to: '/admin/agents?status=approved', text: `${formatNaira(t.commissionsPending)} in agent commissions ready to pay out` },
  ].filter(Boolean);

  return (
    <div>
      <PageHeader title="Overview" description="How the platform is doing right now." />

      {attention.length > 0 && (
        <div className="mb-6 space-y-2">
          {attention.map((a) => (
            <Link key={a.to} to={a.to} className="flex items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 ring-1 ring-inset ring-amber-200 transition hover:bg-amber-100">
              <AlertTriangle className="size-4 shrink-0" />{a.text}<span className="ml-auto font-semibold">Review</span>
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students" value={t.students.toLocaleString()} hint={`${t.suspendedStudents} suspended`} icon={Users} />
        <StatCard label="Active ID cards" value={t.activeCards.toLocaleString()} hint={`${t.suspendedCards} suspended · ${t.expiredCards} expired`} icon={CreditCard} tone="emerald" />
        <StatCard label="Total revenue" value={formatNaira(t.revenue)} hint={`${t.paidPayments} successful payments`} icon={Banknote} tone="amber" />
        <StatCard label="Last 30 days" value={formatNaira(t.revenue30d)} icon={TrendingUp} tone="sky" />
        <StatCard label="Approved agents" value={t.agentsApproved} hint={`${t.agentsPending} pending · ${t.referredStudents} referred students`} icon={Handshake} />
        <StatCard label="Commissions to pay" value={formatNaira(t.commissionsPending)} hint={`${formatNaira(t.commissionsPaid)} paid so far`} icon={Wallet} tone="rose" />
        <StatCard label="Face-check pass rate" value={passRate === null ? '—' : `${passRate}%`} hint={`${liveness.passed} passed · ${liveness.failed} failed (30 days)`} icon={ScanFace} tone="emerald" />
        <StatCard label="Awaiting face check" value={t.awaitingCards} hint="Paid, but no verified capture" icon={ScanFace} tone="amber" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="New students" description="Last 30 days"><BarChart data={stats.signups} /></Card>
        <Card title="Revenue" description="Last 30 days"><BarChart data={stats.revenue} format={formatNaira} color="bg-emerald-500" /></Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card title="Onboarding funnel" description="Where students drop off"><Funnel steps={stats.funnel} /></Card>
        <div className="grid gap-6">
          <Card title="Newest students" action={<Link to="/admin/users" className="text-sm font-semibold text-brand-600 hover:text-brand-700">View all</Link>}>
            <ul className="divide-y divide-slate-100">
              {stats.recentUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <Link to={`/admin/users/${u.id}`} className="min-w-0"><PersonCell name={u.name} email={u.email} photoUrl={u.photoUrl} /></Link>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(u.createdAt)}</span>
                </li>
              ))}
              {!stats.recentUsers.length && <li className="py-3 text-sm text-slate-500">No students yet.</li>}
            </ul>
          </Card>
          <Card title="Latest payments" action={<Link to="/admin/payments" className="text-sm font-semibold text-brand-600 hover:text-brand-700">View all</Link>}>
            <ul className="divide-y divide-slate-100">
              {stats.recentPayments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <PersonCell name={p.user?.name ?? 'Unknown'} email={p.user?.email} photoUrl={p.user?.photoUrl} sub={formatDate(p.paidAt)} />
                  <span className="shrink-0 text-sm font-bold text-emerald-700">{formatNaira(p.amount)}</span>
                </li>
              ))}
              {!stats.recentPayments.length && <li className="py-3 text-sm text-slate-500">No payments yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
