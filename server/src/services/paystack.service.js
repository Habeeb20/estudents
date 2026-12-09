import crypto from 'node:crypto';
import axios from 'axios';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
  const PAYSTACK_URL = 'https://api.paystack.co';

const client = axios.create({
  baseURL: 'https://api.paystack.co',
  timeout: 20000,
  headers: { Authorization: `Bearer ${env.paystack.secretKey}` },
});

const call = async (request) => {
  try {
    const { data } = await request();
    return data.data;
  } catch (err) {
    console.error('Paystack error:', err.response?.data ?? err.message);
    throw new ApiError(502, 'Payment provider is unavailable. Please try again shortly.');
  }
};

export const initializeTransaction = ({ email, amount, reference, callbackUrl, metadata }) =>
  call(() =>
    client.post('/transaction/initialize', {
      email,
      amount,
      reference,
      currency: 'NGN',
      callback_url: callbackUrl,
      metadata,
    }),
  );

export const verifyTransaction = (reference) =>
  call(() => client.get(`/transaction/verify/${encodeURIComponent(reference)}`));

export const isValidWebhookSignature = (rawBody, signature) => {
  if (!rawBody || !signature) return false;
  const expected = crypto.createHmac('sha512', env.paystack.secretKey).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
