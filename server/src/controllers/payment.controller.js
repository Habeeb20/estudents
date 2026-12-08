import crypto from 'node:crypto';
import { env } from '../config/env.js';
import Liveness from '../models/Liveness.js';
import Payment from '../models/Payment.js';
import StudentCard from '../models/StudentCard.js';
import { confirmPayment } from '../services/card.service.js';
import { initializeTransaction, isValidWebhookSignature } from '../services/paystack.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const initializePayment = asyncHandler(async (req, res) => {
  const { user } = req;

  if (!user.isProfileComplete()) throw new ApiError(400, 'Complete your profile before paying for your ID card.');
  if (!user.profilePhoto?.url) throw new ApiError(400, 'Upload a profile photo before paying for your ID card.');
  if (!(await Liveness.exists({ user: user._id, status: 'passed' }))) {
    throw new ApiError(400, 'Verify your face before paying for your ID card.');
  }
  if (await StudentCard.exists({ user: user._id })) {
    throw new ApiError(409, 'You already have a student ID card.');
  }

  const reference = `SID_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
  const amount = env.card.feeNgn * 100; // kobo

  const transaction = await initializeTransaction({
    email: user.email,
    amount,
    reference,
    callbackUrl: `${env.clientUrl}/payment/callback`,
    metadata: { userId: String(user._id), purpose: 'student_id_card' },
  });

  await Payment.create({
    user: user._id,
    reference,
    amount,
    authorizationUrl: transaction.authorization_url,
    accessCode: transaction.access_code,
  });

  sendSuccess(res, {
    reference,
    authorizationUrl: transaction.authorization_url,
    amount: env.card.feeNgn,
  }, 'Payment initialised');
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ reference: req.params.reference, user: req.user._id });
  if (!payment) throw new ApiError(404, 'Payment not found');

  const result = await confirmPayment(payment.reference);
  sendSuccess(res, {
    status: result.card ? 'success' : result.payment.status,
    cardIssued: Boolean(result.card),
    cardStatus: result.card?.status ?? null,
  }, result.card ? 'Payment confirmed' : 'Payment not completed yet');
});

export const listPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .select('reference amount currency status channel paidAt createdAt');
  sendSuccess(res, { payments });
});

/** Paystack webhook. Always answers 200 for valid signatures so Paystack does not retry forever. */
export const paystackWebhook = asyncHandler(async (req, res) => {
  if (!isValidWebhookSignature(req.rawBody, req.headers['x-paystack-signature'])) {
    throw new ApiError(401, 'Invalid signature');
  }

  const { event, data } = req.body ?? {};
  if (event === 'charge.success' && data?.reference) {
    try {
      await confirmPayment(data.reference);
    } catch (err) {
      console.error(`Webhook processing failed for ${data.reference}:`, err.message);
    }
  }
  res.sendStatus(200);
});
