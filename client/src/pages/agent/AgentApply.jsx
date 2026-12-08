import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, Clock, Handshake, Megaphone, Wallet, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/client.js';
import { agentApi } from '../../api/services.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Panel from '../../components/ui/Panel.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { fieldErrors } from '../../utils/errors.js';
import { formatNaira } from '../../utils/format.js';

const perks = [
  { icon: Megaphone, title: 'Share your link', text: 'You get a personal referral code and sign-up link.' },
  { icon: BadgeCheck, title: 'Students get verified', text: 'They sign up, verify their face and pay for their ID card.' },
  { icon: Wallet, title: 'You get paid', text: 'Earn a commission for every card your referrals pay for.' },
];

export default function AgentApply() {
  const { refreshProfile } = useAuth();
  const [agent, setAgent] = useState(undefined);
  const [form, setForm] = useState({ campus: '', motivation: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    agentApi.me().then((d) => setAgent(d.agent)).catch((err) => { setAgent(null); setFormError(getErrorMessage(err)); });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      const res = await agentApi.apply({ ...(form.campus.trim() && { campus: form.campus.trim() }), motivation: form.motivation.trim() });
      setAgent(res.agent);
      await refreshProfile();
      toast.success('Application sent');
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (agent === undefined) return <Spinner />;
  const status = agent?.status;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Earn as an agent</h1>
        <p className="mt-1.5 text-slate-500">Help other students get their verified ID and earn a commission for each one.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {perks.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-5" /></span>
            <h2 className="mt-4 font-bold">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{text}</p>
          </div>
        ))}
      </div>

      {status === 'approved' && (
        <Panel>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full bg-emerald-100 text-emerald-600"><BadgeCheck className="size-6" /></span><div><p className="font-bold">You’re an approved agent</p><p className="text-sm text-slate-500">You earn {formatNaira(agent.commissionPerCard)} for every paid ID card.</p></div></div>
            <Link to="/agent"><Button>Open agent dashboard<ArrowRight className="size-4" /></Button></Link>
          </div>
        </Panel>
      )}

      {status === 'pending' && <Alert tone="info" title="Application under review"><span className="inline-flex items-center gap-1.5"><Clock className="size-4" />We’ll review it shortly. You’ll see your referral code here once you’re approved.</span></Alert>}
      {status === 'suspended' && <Alert tone="error" title="Your agent account is suspended">{agent.statusReason || 'Please contact support.'}</Alert>}

      {(status === undefined || status === null || status === 'rejected') && (
        <form onSubmit={submit} noValidate>
          <Panel title="Apply to become an agent" description="Tell us a little about yourself. An admin reviews every application.">
            {status === 'rejected' && <Alert tone="warning" title="Your last application was not approved" className="mb-5"><span className="inline-flex items-start gap-1.5"><XCircle className="mt-0.5 size-4 shrink-0" />{agent.statusReason || 'You can update your details and apply again.'}</span></Alert>}
            {formError && !Object.keys(errors).length && <Alert tone="error" className="mb-5">{formError}</Alert>}
            <div className="space-y-5">
              <Input label="Campus or institution (optional)" placeholder="e.g. University of Ibadan" value={form.campus} onChange={(e) => setForm((f) => ({ ...f, campus: e.target.value }))} error={errors.campus} />
              <div>
                <label htmlFor="motivation" className="mb-1.5 block text-sm font-medium text-slate-700">Why do you want to be an agent?</label>
                <textarea id="motivation" rows={4} maxLength={300} value={form.motivation} onChange={(e) => setForm((f) => ({ ...f, motivation: e.target.value }))} placeholder="e.g. I’m a course rep with a large student community." className="block w-full rounded-xl border-0 py-2.5 text-sm shadow-sm ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-brand-600" />
                <p className="mt-1.5 flex justify-between text-xs"><span className="text-rose-600">{errors.motivation}</span><span className="text-slate-400">{form.motivation.length}/300</span></p>
              </div>
            </div>
            <div className="mt-6 flex justify-end"><Button type="submit" icon={Handshake} loading={saving}>{status === 'rejected' ? 'Apply again' : 'Submit application'}</Button></div>
          </Panel>
        </form>
      )}
    </div>
  );
}
