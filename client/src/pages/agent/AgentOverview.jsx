import { useEffect, useState } from 'react';
import { BadgeCheck, Check, Copy, CreditCard, Link2, MessageCircle, Percent, ScanFace, Users, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/client.js';
import { agentApi } from '../../api/services.js';
import { Card, Funnel, PageHeader, StatCard } from '../../components/admin/ui.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { formatNaira } from '../../utils/format.js';

export default function AgentOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    agentApi.stats().then(setStats).catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!stats) return <Spinner />;

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      toast.success(`${what} copied`);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      toast.error('Could not copy. Select and copy it manually.');
    }
  };
  const share = `Get your verified student ID and find student jobs on Campus Pass. Sign up with my link: ${stats.link}`;

  return (
    <div>
      <PageHeader title="Agent dashboard" description={`You earn ${formatNaira(stats.commissionPerCard)} for every referred student who pays for an ID card.`} />

      <section className="relative overflow-hidden rounded-3xl bg-brand-950 p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-brand-600/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-10">
          <div>
            <p className="text-sm font-semibold text-brand-200">Your referral code</p>
            <p className="mt-1 font-mono text-4xl font-extrabold tracking-[0.18em] text-accent-400 sm:text-5xl">{stats.code}</p>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand-200">Your sign-up link</p>
            <div className="mt-1 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-white/15"><Link2 className="size-4 shrink-0 text-brand-300" /><span className="truncate text-sm">{stats.link}</span></div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="accent" icon={copied === 'Link' ? Check : Copy} onClick={() => copy(stats.link, 'Link')}>Copy link</Button>
              <Button variant="secondary" icon={copied === 'Code' ? Check : Copy} onClick={() => copy(stats.code, 'Code')}>Copy code</Button>
              <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400"><MessageCircle className="size-4" />Share on WhatsApp</a>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students referred" value={stats.referrals} icon={Users} />
        <StatCard label="Face verified" value={stats.verified} icon={ScanFace} tone="sky" />
        <StatCard label="Cards paid for" value={stats.cardsIssued} icon={CreditCard} tone="emerald" />
        <StatCard label="Conversion" value={`${stats.conversion}%`} hint="Referrals that paid" icon={Percent} tone="amber" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Your earnings" action={<Link to="/agent/earnings" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Details</Link>}>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-amber-50 p-4"><p className="text-xs font-medium text-amber-800">Waiting to be paid</p><p className="mt-1 text-2xl font-extrabold text-amber-900">{formatNaira(stats.earnings.pending)}</p></div>
            <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-medium text-emerald-800">Paid to you</p><p className="mt-1 text-2xl font-extrabold text-emerald-900">{formatNaira(stats.earnings.paid)}</p></div>
          </div>
          {!stats.bank && (
            <Alert tone="warning" className="mt-4" title="Add your bank details">
              We can’t pay you until you do. <Link to="/agent/settings" className="font-semibold underline">Add them now</Link>
            </Alert>
          )}
          {stats.bank && <p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><Wallet className="size-4" />Payouts go to {stats.bank.bankName} ····{stats.bank.accountNumber.slice(-4)}</p>}
        </Card>
        <Card title="Your referral funnel" description="How far your referrals have got">
          <Funnel steps={[
            { label: 'Signed up', value: stats.referrals },
            { label: 'Profile complete', value: stats.profileComplete },
            { label: 'Face verified', value: stats.verified },
            { label: 'Card paid', value: stats.cardsIssued },
          ]} />
        </Card>
      </div>

      <Card className="mt-6" title="Tips to earn more">
        <ul className="grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
          {['Share your link in class, hostel and course WhatsApp groups.', 'Remind friends to verify their face. It takes about a minute.', 'You are only paid once a referred student’s card payment succeeds.'].map((t) => (
            <li key={t} className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />{t}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
