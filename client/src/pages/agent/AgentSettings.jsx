import { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/client.js';
import { agentApi } from '../../api/services.js';
import { PageHeader } from '../../components/admin/ui.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Panel from '../../components/ui/Panel.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { fieldErrors } from '../../utils/errors.js';

export default function AgentSettings() {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    agentApi.me().then(({ agent }) => setForm({ bankName: agent?.bank?.bankName ?? '', accountNumber: agent?.bank?.accountNumber ?? '', accountName: agent?.bank?.accountName ?? '' }));
  }, []);

  if (!form) return <Spinner />;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      await agentApi.saveBank(form);
      toast.success('Bank details saved');
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(Object.keys(fieldErrors(err)).length ? '' : getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Payout details" description="Your commissions are paid to this bank account." />
      <form onSubmit={save} noValidate>
        <Panel>
          {formError && <Alert tone="error" className="mb-5">{formError}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Bank name" placeholder="e.g. GTBank" value={form.bankName} onChange={set('bankName')} error={errors.bankName} icon={Landmark} />
            <Input label="Account number" inputMode="numeric" maxLength={10} placeholder="10 digits" value={form.accountNumber} onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value.replace(/\D/g, '') }))} error={errors.accountNumber} />
            <Input label="Account name" className="sm:col-span-2" value={form.accountName} onChange={set('accountName')} error={errors.accountName} hint="Exactly as it appears on the account." />
          </div>
          <div className="mt-6 flex justify-end"><Button type="submit" loading={saving}>Save bank details</Button></div>
        </Panel>
      </form>
    </div>
  );
}
