import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Ban, CheckCircle2, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { getErrorMessage } from '../../api/client.js';
import { adminApi } from '../../api/services.js';
import { Avatar, Card, Field, PromptModal, StatusBadge } from '../../components/admin/ui.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { formatDate, formatNaira, timeAgo } from '../../utils/format.js';

export const FAILURE_LABELS = {
  face_mismatch: 'Face did not match the profile photo',
  no_face: 'No clear face found',
  invalid_capture: 'Capture could not be used',
  too_fast: 'Completed too quickly',
  challenge_mismatch: 'Challenges not completed correctly',
  no_profile_photo: 'No profile photo',
};

export default function AdminUserDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // 'suspend-user' | 'reactivate-user' | 'suspend-card' | 'reactivate-card'

  const load = useCallback(() => {
    adminApi.user(id).then(setDetail).catch((err) => setError(getErrorMessage(err)));
  }, [id]);
  useEffect(load, [load]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!detail) return <Spinner />;

  const { user, card, liveness, payments } = detail;
  const name = `${user.firstName} ${user.lastName}`;

  const modals = {
    'suspend-user': { title: `Suspend ${name}?`, description: 'They are signed out everywhere and cannot log in until reactivated.', label: 'Reason', confirmLabel: 'Suspend account', tone: 'danger', message: 'Account suspended', run: (reason) => adminApi.setUserStatus(id, { status: 'suspended', reason }) },
    'reactivate-user': { title: `Reactivate ${name}?`, description: 'They will be able to sign in again.', confirmLabel: 'Reactivate', message: 'Account reactivated', run: () => adminApi.setUserStatus(id, { status: 'active' }) },
    'suspend-card': { title: 'Suspend this ID card?', description: 'The card stops being valid immediately.', label: 'Reason', confirmLabel: 'Suspend card', tone: 'danger', message: 'Card suspended', run: (reason) => adminApi.setCardStatus(card.id, { status: 'suspended', reason }) },
    'reactivate-card': { title: 'Reactivate this ID card?', confirmLabel: 'Reactivate card', message: 'Card reactivated', run: () => adminApi.setCardStatus(card.id, { status: 'active' }) },
  };
  const active = modal && modals[modal];

  return (
    <div className="space-y-6">
      <Link to="/admin/users" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />All students</Link>

      <section className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:p-6">
        <Avatar name={name} src={user.photoUrl} className="size-20 text-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{name}</h1>
            <StatusBadge status={user.status} />
          </div>
          <p className="mt-1 text-slate-500">{user.email} · {user.phone}</p>
          <p className="mt-1 text-xs text-slate-400">Joined {formatDate(user.createdAt)} · Last login {user.lastLoginAt ? timeAgo(user.lastLoginAt) : 'never'}</p>
        </div>
        {user.role === 'student' && (user.status === 'active'
          ? <Button variant="danger" icon={Ban} onClick={() => setModal('suspend-user')}>Suspend account</Button>
          : <Button icon={CheckCircle2} onClick={() => setModal('reactivate-user')}>Reactivate</Button>)}
      </section>

      {user.status === 'suspended' && (
        <Alert tone="error" title="Account suspended">{user.suspendedReason}{user.suspendedAt && <span className="text-rose-600"> · {formatDate(user.suspendedAt)}</span>}</Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Student details">
          <dl className="grid grid-cols-2 gap-4">
            <Field label="Institution">{user.institution}</Field>
            <Field label="Department">{user.department}</Field>
            <Field label="Matric number">{user.matricNumber}</Field>
            <Field label="Level">{user.level && `${user.level} level`}</Field>
            <Field label="Graduation year">{user.graduationYear}</Field>
            <Field label="Date of birth">{user.dateOfBirth && formatDate(user.dateOfBirth)}</Field>
            <Field label="Email verified">{user.emailVerified ? 'Yes' : 'No'}</Field>
            <Field label="Biometric consent">{user.consentAcceptedAt ? formatDate(user.consentAcceptedAt) : 'Not recorded'}</Field>
            <Field label="Referred by">{user.referral && <Link to={`/admin/agents/${user.referral.agentId}`} className="text-brand-600 hover:underline">{user.referral.agentName} ({user.referral.code})</Link>}</Field>
          </dl>
          {!user.institution && <p className="text-sm text-slate-500">This student has not completed their profile yet.</p>}
        </Card>

        <Card title="Student ID card" action={card && <StatusBadge status={card.status} />}>
          {card ? (
            <>
              <dl className="grid grid-cols-2 gap-4">
                <Field label="Card number"><span className="font-mono tracking-wider">{card.cardNumber}</span></Field>
                <Field label="Issued">{formatDate(card.issuedAt)}</Field>
                <Field label="Expires">{formatDate(card.expiresAt)}</Field>
                <Field label="Suspension reason">{card.suspendedReason}</Field>
              </dl>
              <div className="mt-5">
                {card.status === 'suspended'
                  ? <Button variant="secondary" onClick={() => setModal('reactivate-card')}>Reactivate card</Button>
                  : <Button variant="danger" icon={ShieldAlert} onClick={() => setModal('suspend-card')}>Suspend card</Button>}
              </div>
            </>
          ) : <p className="text-sm text-slate-500">No card has been issued.</p>}
        </Card>
      </div>

      <Card title="Face checks" description="Images are private biometric data. Opening this page is recorded in the audit log.">
        {liveness.length ? (
          <ul className="divide-y divide-slate-100">
            {liveness.map((a) => (
              <li key={a.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                {a.imageUrl ? <img src={a.imageUrl} alt="Live capture" className="aspect-[3/4] w-12 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" /> : <span className="grid aspect-[3/4] w-12 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs text-slate-400">No image</span>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><StatusBadge status={a.status} />{a.similarity !== null && <span className="text-sm font-semibold">{a.similarity}% match</span>}</div>
                  <p className="mt-1 text-xs text-slate-500">{a.failureReason ? FAILURE_LABELS[a.failureReason] ?? a.failureReason : a.challenges.join(' · ').replace(/_/g, ' ')}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">{timeAgo(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No face checks yet.</p>}
      </Card>

      <Card title="Payments">
        {payments.length ? (
          <ul className="divide-y divide-slate-100">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0"><p className="truncate font-mono text-xs text-slate-500">{p.reference}</p><p className="text-xs text-slate-400">{formatDate(p.paidAt ?? p.createdAt)}</p></div>
                <div className="flex items-center gap-3"><StatusBadge status={p.status} /><span className="text-sm font-bold">{formatNaira(p.amount)}</span></div>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No payments yet.</p>}
      </Card>

      <PromptModal
        open={Boolean(active)}
        title={active?.title}
        description={active?.description}
        label={active?.label}
        placeholder="Visible to other admins in the audit log"
        confirmLabel={active?.confirmLabel}
        tone={active?.tone}
        type="textarea"
        onConfirm={async (reason) => { await active.run(reason); toast.success(active.message); load(); }}
        onClose={() => setModal(null)}
      />
    </div>
  );
}
