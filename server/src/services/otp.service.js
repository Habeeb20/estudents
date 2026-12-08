import crypto from 'node:crypto';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { sendVerificationOtpEmail } from './mail.service.js';

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

/** Keyed hash (HMAC) bound to the user, so a stolen database cannot be used to read or replay codes. */
const hashOtp = (userId, otp) =>
  crypto.createHmac('sha256', env.jwt.accessSecret).update(`${userId}:${otp}`).digest('hex');

/**
 * Generates a 6-digit code, stores its hash and emails it.
 * The user document must have been loaded with: +emailOtpSentAt +emailOtpWindowStart +emailOtpSendCount
 * Returns { sent } (false when the mail provider failed; the user can ask for a new code).
 */
export const issueEmailOtp = async (user) => {
  const now = Date.now();

  const sinceLast = user.emailOtpSentAt ? now - user.emailOtpSentAt.getTime() : Infinity;
  if (sinceLast < OTP_RESEND_COOLDOWN_MS) {
    const retryAfter = Math.ceil((OTP_RESEND_COOLDOWN_MS - sinceLast) / 1000);
    throw new ApiError(429, `Please wait ${retryAfter}s before requesting another code.`, { retryAfter });
  }

  if (!user.emailOtpWindowStart || now - user.emailOtpWindowStart.getTime() > HOUR_MS) {
    user.emailOtpWindowStart = new Date(now);
    user.emailOtpSendCount = 0;
  }
  if (user.emailOtpSendCount >= MAX_SENDS_PER_HOUR) {
    throw new ApiError(429, 'Too many codes requested. Please try again in an hour.');
  }

  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  user.emailOtpHash = hashOtp(user._id, otp);
  user.emailOtpExpires = new Date(now + OTP_TTL_MS);
  user.emailOtpAttempts = 0;
  user.emailOtpSentAt = new Date(now);
  user.emailOtpSendCount += 1;
  await user.save({ validateBeforeSave: false });

  try {
    await sendVerificationOtpEmail(user, otp, OTP_TTL_MS / 60000);
    return { sent: true };
  } catch (err) {
    console.error('Failed to send verification email:', err.message);
    return { sent: false };
  }
};

/**
 * Checks a submitted code and, if correct, marks the email as verified.
 * The user must have been loaded with: +emailOtpHash +emailOtpExpires +emailOtpAttempts
 */
export const verifyEmailOtp = async (user, otp) => {
  if (!user.emailOtpHash || !user.emailOtpExpires || user.emailOtpExpires < new Date()) {
    throw new ApiError(400, 'This code has expired. Please request a new one.');
  }
  if ((user.emailOtpAttempts ?? 0) >= OTP_MAX_ATTEMPTS) {
    throw new ApiError(429, 'Too many wrong attempts. Please request a new code.');
  }

  const expected = Buffer.from(user.emailOtpHash);
  const actual = Buffer.from(hashOtp(user._id, otp));
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    user.emailOtpAttempts = (user.emailOtpAttempts ?? 0) + 1;
    await user.save({ validateBeforeSave: false });
    const left = OTP_MAX_ATTEMPTS - user.emailOtpAttempts;
    throw new ApiError(
      400,
      left > 0 ? `Incorrect code. ${left} ${left === 1 ? 'attempt' : 'attempts'} left.` : 'Too many wrong attempts. Please request a new code.',
    );
  }

  user.emailVerified = true;
  user.emailVerifiedAt = new Date();
  user.emailOtpHash = undefined;
  user.emailOtpExpires = undefined;
  user.emailOtpAttempts = 0;
  await user.save({ validateBeforeSave: false });
};
