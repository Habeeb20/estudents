import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, Copy, Lock } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import { loansApi } from '../../api/loans.js';
import Alert from '../ui/Alert.jsx';
import Spinner from '../ui/Spinner.jsx';
import { formatDate } from '../../utils/format.js';
import { naira } from '../student-shop/utils.js';
import { openPaystack } from './paystack.js';
import SignaturePad from './SignaturePad.jsx';
import { Badge, Btn, Field, FileField, Section, inputClass } from './ui.jsx';

const ID_TYPES = [
  ['nin', 'National ID / NIN slip'],
  ['voters_card', 'Voter’s card'],
  ['drivers_license', 'Driver’s licence'],
  ['passport', 'International passport'],
  ['other', 'Other government ID'],
];

const PERIODS = { semester: 'semester', yearly: 'year', session: 'academic session' };

/* ---------- draft sections ---------- */

function DetailsSection({ app, onChange }) {
  const [form, setForm] = useState({
    institutionType: app.institutionType || '',
    amount: app.amount || '',
    bankName: app.payoutAccount?.bankName || '',
    accountNumber: app.payoutAccount?.accountNumber || '',
    accountName: app.payoutAccount?.accountName || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async () => {
    setSaving(true);
    try {
      const result = await loansApi.update(app.id, {
        institutionType: form.institutionType,
        amount: Number(form.amount),
        payoutAccount: { bankName: form.bankName, accountNumber: form.accountNumber, accountName: form.accountName },
      });
      onChange(result);
      toast.success('Loan details saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="1. Loan details" subtitle="Choose your type of school and how much you need." done={app.checklist.details}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type of institution" className="sm:col-span-2">
          <select value={form.institutionType} onChange={set('institutionType')} className={inputClass(false)}>
            <option value="">Select your institution type</option>
            {app.loan?.institutionTypes.map((type) => (
              <option key={type.id} value={type.id}>{type.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Amount (₦)" hint={`Between ${naira(app.loan?.minAmount)} and ${naira(app.loan?.maxAmount)}`}>
          <input type="number" value={form.amount} onChange={set('amount')} className={inputClass(false)} />
        </Field>
        <div className="rounded-2xl bg-slate-50 p-4 text-sm">
          <p className="flex justify-between"><span className="text-slate-500">Interest ({app.terms.interestPercent}%)</span><span className="font-semibold">{naira(app.interestAmount)}</span></p>
          <p className="mt-1 flex justify-between"><span className="text-slate-500">You will repay</span><span className="font-bold">{naira(app.totalRepayable)}</span></p>
          <p className="mt-1 text-xs text-slate-400">Within {app.terms.repaymentMonths} month(s) after payout</p>
        </div>
        <Field label="Bank for your payout"><input value={form.bankName} onChange={set('bankName')} className={inputClass(false)} /></Field>
        <Field label="Account number"><input value={form.accountNumber} onChange={(e) => setForm((p) => ({ ...p, accountNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))} inputMode="numeric" className={inputClass(false)} /></Field>
        <Field label="Account name" className="sm:col-span-2"><input value={form.accountName} onChange={set('accountName')} className={inputClass(false)} /></Field>
      </div>
      <Btn className="mt-5" loading={saving} onClick={save}>Save loan details</Btn>
    </Section>
  );
}

function DocumentsSection({ app, onChange }) {
  const upload = (kind) => async (file) => onChange(await loansApi.uploadDocument(app.id, kind, file));
  return (
    <Section title="2. Documents" subtitle="JPG, PNG, WebP or PDF, up to 6MB each." done={app.checklist.documents}>
      <div className="space-y-3">
        <FileField label="School ID card" hint="Front of your current school ID" file={app.documents.schoolId} onUpload={upload('schoolId')} />
        <FileField label="JAMB result" hint="Your JAMB result slip" file={app.documents.jambResult} onUpload={upload('jambResult')} />
        <FileField label="Admission letter" hint="Your school admission letter" file={app.documents.admissionLetter} onUpload={upload('admissionLetter')} />
        {app.requiresCgpa && (
          <FileField label="Latest CGPA result" hint="Required from second year upward" file={app.documents.cgpaResult} onUpload={upload('cgpaResult')} />
        )}
      </div>
    </Section>
  );
}

function GuarantorForm({ app, index, onChange }) {
  const g = app.guarantors[index] || {};
  const [form, setForm] = useState({
    fullName: g.fullName || '', phone: g.phone || '', email: g.email || '', relationship: g.relationship || '',
    address: g.address || '', occupation: g.occupation || '', idType: g.idType || '',
  });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async () => {
    setSaving(true);
    try {
      onChange(await loansApi.saveGuarantor(app.id, index, form, file));
      setFile(null);
      toast.success(`Guarantor ${index + 1} saved`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 p-5">
      <p className="mb-4 font-bold">Guarantor {index + 1}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name"><input value={form.fullName} onChange={set('fullName')} className={inputClass(false)} /></Field>
        <Field label="Phone number"><input value={form.phone} onChange={set('phone')} inputMode="tel" className={inputClass(false)} /></Field>
        <Field label="Email (optional)"><input value={form.email} onChange={set('email')} type="email" className={inputClass(false)} /></Field>
        <Field label="Relationship to you"><input value={form.relationship} onChange={set('relationship')} placeholder="e.g. Uncle, Mentor" className={inputClass(false)} /></Field>
        <Field label="Occupation (optional)"><input value={form.occupation} onChange={set('occupation')} className={inputClass(false)} /></Field>
        <Field label="ID type">
          <select value={form.idType} onChange={set('idType')} className={inputClass(false)}>
            <option value="">Select ID type</option>
            {ID_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Home address" className="sm:col-span-2"><input value={form.address} onChange={set('address')} className={inputClass(false)} /></Field>
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">ID card (photo or PDF)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold"
          />
          {g.idCard?.url && !file && (
            <a href={g.idCard.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-emerald-700 hover:underline">ID card uploaded · View</a>
          )}
        </div>
      </div>
      <Btn className="mt-4" loading={saving} onClick={save}>Save guarantor {index + 1}</Btn>
    </div>
  );
}

function AgreementSection({ app, onChange }) {
  const [accepted, setAccepted] = useState(false);
  const [signedName, setSignedName] = useState('');
  const [signature, setSignature] = useState(null);
  const [saving, setSaving] = useState(false);

  const sign = async () => {
    if (!signature) return toast.error('Draw your signature first');
    setSaving(true);
    try {
      onChange(await loansApi.signAgreement(app.id, { signedName, accepted: String(accepted) }, signature));
      toast.success('Agreement signed');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Section title="4. Loan agreement" subtitle="Read the agreement and sign it." done={app.agreement.signed}>
      <div className="max-h-64 overflow-y-auto whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
        {app.agreementTemplate?.text}
      </div>
      {app.agreement.signed ? (
        <p className="mt-4 text-sm font-semibold text-emerald-700">
          Signed by {app.agreement.signedName} on {formatDate(app.agreement.signedAt)}. Changing the loan amount means signing again.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 size-4" />
            I have read and accept this loan agreement.
          </label>
          <Field label="Type your full name"><input value={signedName} onChange={(e) => setSignedName(e.target.value)} className={inputClass(false)} /></Field>
          <SignaturePad onChange={setSignature} />
          <Btn loading={saving} disabled={!accepted || !signedName} onClick={sign}>Sign agreement</Btn>
        </div>
      )}
    </Section>
  );
}

function PaySection({ app, onChange }) {
  const [paying, setPaying] = useState(false);
  const ready = app.missing.length === 0;

  const pay = async () => {
    setPaying(true);
    try {
      const init = await loansApi.pay(app.id);
      await openPaystack(init.accessCode, {
        onSuccess: async () => {
          try {
            const result = await loansApi.verifyPay(app.id, init.reference);
            onChange(result);
            toast.success(result.application.status === 'submitted' ? 'Application submitted' : 'Payment received. We’re confirming it.');
          } catch (err) {
            toast.error(getErrorMessage(err));
          } finally {
            setPaying(false);
          }
        },
        onCancel: () => setPaying(false),
        onError: (error) => {
          toast.error(error?.message || 'Payment failed. Please try again.');
          setPaying(false);
        },
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setPaying(false);
    }
  };

  return (
    <Section title="5. Pay and submit" subtitle={`A ${naira(app.fee.amount)} application fee is paid online with Paystack.`} done={false}>
      {!ready && (
        <Alert tone="warning" title="Still to do">
          <ul className="list-disc pl-5">{app.missing.map((item) => <li key={item}>{item}</li>)}</ul>
        </Alert>
      )}
      <Btn className="mt-4 w-full sm:w-auto" disabled={!ready} loading={paying} onClick={pay}>
        <Lock className="size-4" />
        Pay {naira(app.fee.amount)} and submit
      </Btn>
    </Section>
  );
}

/* ---------- after submission ---------- */

const STATUS_TEXT = {
  submitted: 'Your application is under review. This page updates when a decision is made.',
  approved: 'Your loan has been approved. The money will be paid into your account soon.',
  disbursed: 'Your loan has been paid out. Please repay before the due date below.',
  repaid: 'This loan is fully repaid. Thank you!',
};

function RefundForm({ app, onChange }) {
  const [form, setForm] = useState({ amount: '', paidAt: new Date().toISOString().slice(0, 10), bankName: '', reference: '', note: '' });
  const [receipt, setReceipt] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async () => {
    if (!receipt) return toast.error('Attach your payment receipt');
    setSaving(true);
    try {
      onChange(await loansApi.refund(app.id, form, receipt));
      setForm((prev) => ({ ...prev, amount: '', reference: '', note: '' }));
      setReceipt(null);
      toast.success('Payment submitted for approval');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <div className="rounded-2xl border border-slate-200 p-5">
      <p className="font-bold">Submit a repayment</p>
      <div className="mt-3 grid gap-2 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
        <p><span className="block text-xs text-slate-400">Loan</span>{app.loanName}</p>
        <p><span className="block text-xs text-slate-400">Total to repay</span>{naira(app.totalRepayable)}</p>
        <p><span className="block text-xs text-slate-400">Still owing</span><b>{naira(app.outstanding)}</b></p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Amount you paid (₦)"><input type="number" value={form.amount} onChange={set('amount')} className={inputClass(false)} /></Field>
        <Field label="Date you paid"><input type="date" value={form.paidAt} max={new Date().toISOString().slice(0, 10)} onChange={set('paidAt')} className={inputClass(false)} /></Field>
        <Field label="Bank you paid from"><input value={form.bankName} onChange={set('bankName')} className={inputClass(false)} /></Field>
        <Field label="Transaction reference"><input value={form.reference} onChange={set('reference')} className={inputClass(false)} /></Field>
        <Field label="Note (optional)" className="sm:col-span-2"><input value={form.note} onChange={set('note')} className={inputClass(false)} /></Field>
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Payment receipt (photo or PDF)</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setReceipt(e.target.files?.[0] || null)} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold" />
        </div>
      </div>
      <Btn className="mt-4" loading={saving} onClick={submit}>Submit payment</Btn>
    </div>
  );
}

function RepaymentSection({ app, onChange }) {
  const copy = (text) => navigator.clipboard?.writeText(text).then(() => toast.success('Copied'));
  const account = app.repaymentAccount;

  return (
    <Section title="Repayment" subtitle={app.dueDate ? `Due ${formatDate(app.dueDate)}` : undefined} done={app.status === 'repaid'}>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Total to repay', app.totalRepayable], ['Repaid so far', app.amountRepaid], ['Still owing', app.outstanding]].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs text-slate-400">{label}</p>
            <p className="mt-1 text-lg font-extrabold">{naira(value)}</p>
          </div>
        ))}
      </div>
      {app.isOverdue && <Alert tone="error" className="mt-4">This loan is overdue. Please make a repayment as soon as you can.</Alert>}

      {account && app.status === 'disbursed' && (
        <div className="mt-5 rounded-2xl bg-brand-600/5 p-4 ring-1 ring-brand-600/20">
          <p className="text-sm font-bold">Pay into this account</p>
          <p className="mt-2 text-sm">{account.bankName} · {account.accountName}</p>
          <button type="button" onClick={() => copy(account.accountNumber)} className="mt-1 inline-flex items-center gap-2 font-mono text-lg font-extrabold tracking-widest">
            {account.accountNumber}<Copy className="size-4 text-slate-400" />
          </button>
        </div>
      )}

      {app.status === 'disbursed' && app.outstanding > 0 && <div className="mt-5"><RefundForm app={app} onChange={onChange} /></div>}

      {app.refunds?.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-sm font-bold">Your repayments</p>
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
            {app.refunds.map((refund) => (
              <li key={refund.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div>
                  <p className="font-semibold">{naira(refund.amount)} <span className="font-normal text-slate-500">· {formatDate(refund.paidAt)}</span></p>
                  {refund.rejectionReason && <p className="text-xs text-red-600">{refund.rejectionReason}</p>}
                </div>
                <Badge status={refund.status === 'approved' ? 'repaid' : refund.status === 'rejected' ? 'rejected' : 'pending'} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

/* ---------- page ---------- */

export default function ApplicationView({ id, onBack }) {
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setApp((await loansApi.get(id)).application);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const apply = (result) => setApp(result.application);

  const cancel = async () => {
    if (!window.confirm('Cancel this application? Anything you uploaded will be deleted.')) return;
    try {
      await loansApi.cancel(id);
      onBack();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!app) return <Spinner />;

  const draft = app.status === 'draft';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> All loans
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{app.loanName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {naira(app.amount)} · {app.terms.interestPercent}% interest · repay within {app.terms.repaymentMonths} month(s) · once per {PERIODS[app.terms.accessPeriod]}
          </p>
        </div>
        <Badge status={app.isOverdue ? 'overdue' : app.status} />
      </div>

      {app.status === 'rejected' && <Alert tone="error" title="Application rejected">{app.rejectionReason}</Alert>}
      {STATUS_TEXT[app.status] && <Alert tone="info">{STATUS_TEXT[app.status]}</Alert>}

      {draft && (
        <>
          <DetailsSection app={app} onChange={apply} />
          <DocumentsSection app={app} onChange={apply} />
          <Section title="3. Guarantors" subtitle="Two people who know you and will vouch for you, with their ID cards." done={app.checklist.guarantors}>
            <div className="space-y-4">
              <GuarantorForm app={app} index={0} onChange={apply} />
              <GuarantorForm app={app} index={1} onChange={apply} />
            </div>
          </Section>
          <AgreementSection app={app} onChange={apply} />
          <PaySection app={app} onChange={apply} />
          <button type="button" onClick={cancel} className="text-sm font-semibold text-red-600 hover:underline">Cancel this application</button>
        </>
      )}

      {['disbursed', 'repaid'].includes(app.status) && <RepaymentSection app={app} onChange={apply} />}
    </div>
  );
}