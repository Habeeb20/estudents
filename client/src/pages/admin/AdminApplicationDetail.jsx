import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import { loansAdminApi } from '../../api/loans.js';
import Alert from '../../components/ui/Alert.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import RefundCard from '../../components/loans/RefundCard.jsx';
import { Badge, Btn, Field, FilePreview, inputClass } from '../../components/loans/ui.jsx';
import { naira } from '../../components/student-shop/utils.js';
import { formatDate } from '../../utils/format.js';

const Card = ({ title, children }) => (
  <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200">
    <h2 className="mb-4 text-base font-bold">{title}</h2>
    {children}
  </section>
);

const Info = ({ label, value }) => (
  <div>
    <dt className="text-xs text-slate-400">{label}</dt>
    <dd className="mt-0.5 text-sm font-semibold">{value || '—'}</dd>
  </div>
);

export default function AdminApplicationDetail({ id, onBack }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [checks, setChecks] = useState({});
  const [school, setSchool] = useState({ status: 'pending', source: '', note: '' });
  const [search, setSearch] = useState({ name: '', institution: '' });
  const [records, setRecords] = useState(null);
  const [busy, setBusy] = useState('');
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [payout, setPayout] = useState({ reference: '', note: '' });

  const load = useCallback(async () => {
    try {
      const result = await loansAdminApi.application(id);
      setData(result);
      const app = result.application;
      setChecks(Object.fromEntries((app.review?.docChecks || []).map((c) => [c.key, { verified: c.verified, note: c.note || '' }])));
      setSchool({ status: app.review?.schoolCheck?.status || 'pending', source: app.review?.schoolCheck?.source || '', note: app.review?.schoolCheck?.note || '' });
      setSearch({ name: result.student?.fullName || '', institution: result.student?.institution || '' });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (key, fn, message) => {
    setBusy(key);
    try {
      await fn();
      toast.success(message);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return <Spinner />;

  const { application: app, student, nin, liveness, studentCard, refunds } = data;
  const setCheck = (key, patch) => setChecks((prev) => ({ ...prev, [key]: { verified: false, note: '', ...prev[key], ...patch } }));

  const docRows = [
    ['schoolId', 'School ID card', app.documents.schoolId],
    ['jambResult', 'JAMB result', app.documents.jambResult],
    ['admissionLetter', 'Admission letter', app.documents.admissionLetter],
    ...(app.requiresCgpa ? [['cgpaResult', 'Latest CGPA result', app.documents.cgpaResult]] : []),
    ['guarantor1', `Guarantor 1 ID: ${app.guarantors[0]?.fullName || ''}`, app.guarantors[0]?.idCard],
    ['guarantor2', `Guarantor 2 ID: ${app.guarantors[1]?.fullName || ''}`, app.guarantors[1]?.idCard],
    ['agreement', `Signed agreement (${app.agreement.signedName || ''})`, app.agreement.signature],
  ];

  const saveReview = () =>
    run(
      'review',
      () => loansAdminApi.saveReview(id, { docChecks: Object.entries(checks).map(([key, value]) => ({ key, ...value })), schoolCheck: school }),
      'Review saved',
    );

  const runSearch = async () => {
    try {
      setRecords(await loansAdminApi.schoolRecords(search));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const canApprove = app.status === 'submitted' && app.review?.schoolCheck?.status === 'confirmed';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> All applications
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{student?.fullName}</h1>
          <p className="text-sm text-slate-500">{app.loanName} · {naira(app.amount)} · submitted {formatDate(app.submittedAt)}</p>
        </div>
        <Badge status={app.isOverdue ? 'overdue' : app.status} />
      </div>

      {app.rejectionReason && <Alert tone="error" title="Rejected">{app.rejectionReason}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Student">
          <div className="flex gap-4">
            {student?.photoUrl && <img src={student.photoUrl} alt="" className="size-20 rounded-2xl object-cover ring-1 ring-slate-200" />}
            <dl className="grid flex-1 grid-cols-2 gap-3">
              <Info label="Email" value={student?.email} />
              <Info label="Phone" value={student?.phone} />
              <Info label="Institution" value={student?.institution} />
              <Info label="Department" value={student?.department} />
              <Info label="Matric number" value={student?.matricNumber} />
              <Info label="Level" value={student?.level} />
              <Info label="Date of birth" value={formatDate(student?.dateOfBirth)} />
              <Info label="Graduation year" value={student?.graduationYear} />
            </dl>
          </div>
        </Card>

        <Card title="Identity checks">
          <dl className="grid grid-cols-2 gap-3">
            <Info label="NIN" value={nin ? `${nin.maskedId} · ${nin.fullName}` : 'Not verified'} />
            <Info label="NIN matches profile" value={nin ? `Name ${nin.nameMatch ? '✓' : '✗'} · DOB ${nin.dobMatch === null ? '—' : nin.dobMatch ? '✓' : '✗'}` : '—'} />
            <Info label="Face liveness" value={liveness ? `Passed (${liveness.similarity}% match)` : 'Not done'} />
            <Info label="Student ID card" value={studentCard ? `${studentCard.status} · expires ${formatDate(studentCard.expiresAt)}` : 'None'} />
          </dl>
          {liveness?.imageUrl && <img src={liveness.imageUrl} alt="Liveness capture" className="mt-4 h-28 rounded-xl object-cover ring-1 ring-slate-200" />}
        </Card>

        <Card title="Loan">
          <dl className="grid grid-cols-2 gap-3">
            <Info label="Institution type" value={app.institutionTypeName} />
            <Info label="Period" value={app.periodKey} />
            <Info label="Amount" value={naira(app.amount)} />
            <Info label="Interest" value={`${naira(app.interestAmount)} (${app.terms.interestPercent}%)`} />
            <Info label="Total repayable" value={naira(app.totalRepayable)} />
            <Info label="Repay within" value={`${app.terms.repaymentMonths} month(s)`} />
            <Info label="Payout account" value={app.payoutAccount ? `${app.payoutAccount.bankName} · ${app.payoutAccount.accountNumber} · ${app.payoutAccount.accountName}` : '—'} />
            <Info label="Application fee" value={`${naira(app.fee.amount)} · ${app.fee.status}${app.fee.reference ? ` (${app.fee.reference})` : ''}`} />
          </dl>
        </Card>

        <Card title="Guarantors">
          <div className="space-y-4">
            {app.guarantors.map((g, index) => (
              <dl key={index} className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4">
                <Info label="Name" value={g.fullName} />
                <Info label="Phone" value={g.phone} />
                <Info label="Relationship" value={g.relationship} />
                <Info label="Occupation" value={g.occupation} />
                <div className="col-span-2"><Info label="Address" value={g.address} /></div>
              </dl>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Documents and verification">
        <div className="space-y-4">
          {docRows.map(([key, label, file]) => (
            <div key={key} className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 p-4">
              <FilePreview file={file} label={label} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{label}</p>
                <input value={checks[key]?.note || ''} onChange={(e) => setCheck(key, { note: e.target.value })} placeholder="Note (optional)" className={`${inputClass(false)} mt-2`} />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={Boolean(checks[key]?.verified)} onChange={(e) => setCheck(key, { verified: e.target.checked })} className="size-4" />
                Verified
              </label>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Confirm the student is in the school">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input value={search.name} onChange={(e) => setSearch((s) => ({ ...s, name: e.target.value }))} placeholder="Student name" className={inputClass(false)} />
          <input value={search.institution} onChange={(e) => setSearch((s) => ({ ...s, institution: e.target.value }))} placeholder="Institution" className={inputClass(false)} />
          <Btn variant="secondary" onClick={runSearch}>Search school records</Btn>
        </div>
        {records && !records.configured && (
          <p className="mt-3 text-sm text-amber-700">No school-records provider is connected yet. Confirm manually from the documents (or by contacting the school), then record how below.</p>
        )}
        {records?.configured && (
          <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
            {records.results.length === 0 && <li className="p-3 text-slate-500">No matching student found.</li>}
            {records.results.map((r, i) => (
              <li key={i} className="p-3"><b>{r.fullName}</b> · {r.matricNumber} · {r.institution} · {r.department} · {r.level}</li>
            ))}
          </ul>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Field label="Result">
            <select value={school.status} onChange={(e) => setSchool((s) => ({ ...s, status: e.target.value }))} className={inputClass(false)}>
              <option value="pending">Not checked yet</option>
              <option value="confirmed">Confirmed: student is in the school</option>
              <option value="not_found">Not found</option>
            </select>
          </Field>
          <Field label="How was it confirmed?"><input value={school.source} onChange={(e) => setSchool((s) => ({ ...s, source: e.target.value }))} placeholder="School portal, phone call, admission list..." className={inputClass(false)} /></Field>
          <Field label="Note"><input value={school.note} onChange={(e) => setSchool((s) => ({ ...s, note: e.target.value }))} className={inputClass(false)} /></Field>
        </div>
        {['submitted', 'approved'].includes(app.status) && (
          <Btn className="mt-4" loading={busy === 'review'} onClick={saveReview}>Save review</Btn>
        )}
      </Card>

      {['submitted', 'approved'].includes(app.status) && (
        <Card title="Decision">
          <div className="flex flex-wrap items-center gap-3">
            {app.status === 'submitted' && (
              <Btn variant="success" disabled={!canApprove} loading={busy === 'approve'} onClick={() => run('approve', () => loansAdminApi.approve(id), 'Application approved')}>
                Approve
              </Btn>
            )}
            <Btn variant="secondary" onClick={() => setRejecting((v) => !v)}>Reject</Btn>
          </div>
          {app.status === 'submitted' && !canApprove && (
            <p className="mt-2 text-xs text-slate-500">Save the review with “Confirmed” as the school result to enable approval.</p>
          )}
          {rejecting && (
            <div className="mt-4 flex flex-wrap gap-3">
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason shown to the student" className={`${inputClass(false)} max-w-md`} />
              <Btn variant="danger" loading={busy === 'reject'} onClick={() => run('reject', () => loansAdminApi.reject(id, reason), 'Application rejected')}>Confirm reject</Btn>
            </div>
          )}
          {app.status === 'approved' && (
            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-bold">Record the payout</p>
              <p className="text-xs text-slate-500">Pay {naira(app.amount)} to the student’s account first, then record it here. The due date starts from now.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input value={payout.reference} onChange={(e) => setPayout((p) => ({ ...p, reference: e.target.value }))} placeholder="Transfer reference" className={inputClass(false)} />
                <input value={payout.note} onChange={(e) => setPayout((p) => ({ ...p, note: e.target.value }))} placeholder="Note (optional)" className={inputClass(false)} />
              </div>
              <Btn className="mt-3" loading={busy === 'disburse'} onClick={() => run('disburse', () => loansAdminApi.disburse(id, payout), 'Disbursement recorded')}>Mark as paid out</Btn>
            </div>
          )}
        </Card>
      )}

      {['disbursed', 'repaid'].includes(app.status) && (
        <Card title={`Repayment · due ${formatDate(app.dueDate)} · still owing ${naira(app.outstanding)}`}>
          <p className="mb-4 text-sm text-slate-500">Paid out {formatDate(app.disbursedAt)} · ref {app.disbursement?.reference}</p>
          <div className="space-y-3">
            {refunds.length === 0 && <p className="text-sm text-slate-500">No repayments submitted yet.</p>}
            {refunds.map((refund) => <RefundCard key={refund.id} refund={refund} onChanged={load} />)}
          </div>
        </Card>
      )}
    </div>
  );
}