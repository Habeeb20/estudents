import LoanApplication from '../models/LoanApplication.js';
import ApiError from '../utils/ApiError.js';
import { verifyTransaction } from './paystack.service.js';

/** Confirms the ₦ application fee with Paystack and submits the application. Safe to call repeatedly. */
export async function finalizeApplicationFee(reference, userId) {
  const app = await LoanApplication.findOne({ 'fee.references': reference, ...(userId ? { user: userId } : {}) });
  if (!app) throw new ApiError(404, 'Payment reference not found');
  if (app.fee.status === 'paid') return app;

  let payment;
  try {
    payment = await verifyTransaction(reference);
  } catch (err) {
    console.error('[loan-fee] verify failed:', err.message);
    throw new ApiError(502, 'Could not confirm the payment yet. Please try again.');
  }
  if (payment.status !== 'success') return app;

  if (payment.currency !== 'NGN' || payment.amount !== Math.round(app.fee.amount * 100)) {
    throw new ApiError(409, 'The amount paid does not match the application fee');
  }

  const now = new Date();
  const updated = await LoanApplication.findOneAndUpdate(
    { _id: app._id, status: 'draft', 'fee.status': { $ne: 'paid' } },
    { $set: { 'fee.status': 'paid', 'fee.paidAt': now, 'fee.paidReference': reference, status: 'submitted', submittedAt: now } },
    { new: true },
  );
  return updated || LoanApplication.findById(app._id);
}