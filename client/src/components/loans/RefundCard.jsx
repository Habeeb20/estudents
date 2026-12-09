import { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/client.js';
import { loansAdminApi } from '../../api/loans.js';
import { formatDate } from '../../utils/format.js';
import { naira } from '../student-shop/utils.js';
import { Badge, Btn, FilePreview, inputClass } from './ui.jsx';

export default function RefundCard({ refund, onChanged }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const act = async (fn, message) => {
    setBusy(true);
    try {
      await fn();
      toast.success(message);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          {refund.studentName && <p className="font-bold">{refund.studentName} · {refund.loanName}</p>}
          <p className="text-lg font-extrabold">{naira(refund.amount)}</p>
          <p className="text-sm text-slate-500">
            Paid {formatDate(refund.paidAt)} from {refund.bankName} · ref {refund.reference}
          </p>
          {refund.note && <p className="mt-1 text-sm text-slate-600">“{refund.note}”</p>}
          {refund.totalRepayable !== undefined && (
            <p className="mt-1 text-xs text-slate-400">Repaid so far {naira(refund.amountRepaid)} of {naira(refund.totalRepayable)}</p>
          )}
          {refund.rejectionReason && <p className="mt-1 text-xs text-red-600">{refund.rejectionReason}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-3">
          <Badge status={refund.status === 'approved' ? 'repaid' : refund.status === 'rejected' ? 'rejected' : 'pending'} />
          <FilePreview file={refund.receipt} label="Receipt" />
        </div>
      </div>

      {refund.status === 'pending' && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {rejecting ? (
            <>
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejecting" className={`${inputClass(false)} max-w-sm`} />
              <Btn variant="danger" loading={busy} onClick={() => act(() => loansAdminApi.rejectRefund(refund.id, reason), 'Payment rejected')}>Confirm reject</Btn>
              <Btn variant="secondary" onClick={() => setRejecting(false)}>Cancel</Btn>
            </>
          ) : (
            <>
              <Btn variant="success" loading={busy} onClick={() => act(() => loansAdminApi.approveRefund(refund.id), 'Payment approved')}>Approve payment</Btn>
              <Btn variant="secondary" onClick={() => setRejecting(true)}>Reject</Btn>
            </>
          )}
        </div>
      )}
    </div>
  );
}