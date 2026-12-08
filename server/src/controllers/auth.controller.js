// import { env } from '../config/env.js';
// import User from '../models/User.js';
// import { sendPasswordResetEmail } from '../services/mail.service.js';
// import ApiError from '../utils/ApiError.js';
// import asyncHandler from '../utils/asyncHandler.js';
// import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from '../utils/cookies.js';
// import { sendSuccess } from '../utils/response.js';
// import { generateToken, hashToken, signAccessToken } from '../utils/tokens.js';

// const RESET_WINDOW_MS = 30 * 60 * 1000;

// const startSession = async (res, user) => {
//   const refreshToken = generateToken(40);
//   user.refreshTokenHash = hashToken(refreshToken);
//   user.refreshTokenExpires = new Date(Date.now() + env.jwt.refreshDays * 24 * 60 * 60 * 1000);
//   await user.save({ validateBeforeSave: false });
//   setRefreshCookie(res, refreshToken);
//   return signAccessToken(user._id);
// };

// export const register = asyncHandler(async (req, res) => {
//   const { firstName, lastName, email, phone, password } = req.body;
//   if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');

//   const user = await User.create({
//     firstName,
//     lastName,
//     email,
//     phone,
//     password,
//     consent: { biometric: true, acceptedAt: new Date() },
//   });
//   const accessToken = await startSession(res, user);
//   sendSuccess(res, { user, accessToken }, 'Account created successfully', 201);
// });

// export const login = asyncHandler(async (req, res) => {
//   const { email, password } = req.body;
//   const user = await User.findOne({ email }).select('+password');
//   if (!user || !(await user.comparePassword(password))) {
//     throw new ApiError(401, 'Invalid email or password');
//   }
//   const accessToken = await startSession(res, user);
//   sendSuccess(res, { user, accessToken }, 'Signed in successfully');
// });

// /** Issues a fresh access token from the httpOnly refresh cookie (the refresh token is not rotated). */
// export const refresh = asyncHandler(async (req, res) => {
//   const token = req.cookies?.[REFRESH_COOKIE];
//   if (!token) throw new ApiError(401, 'Session not found');

//   const user = await User.findOne({
//     refreshTokenHash: hashToken(token),
//     refreshTokenExpires: { $gt: new Date() },
//   });
//   if (!user) {
//     clearRefreshCookie(res);
//     throw new ApiError(401, 'Session expired. Please sign in again');
//   }
//   sendSuccess(res, { accessToken: signAccessToken(user._id) });
// });

// export const logout = asyncHandler(async (req, res) => {
//   const token = req.cookies?.[REFRESH_COOKIE];
//   if (token) {
//     await User.updateOne(
//       { refreshTokenHash: hashToken(token) },
//       { $unset: { refreshTokenHash: 1, refreshTokenExpires: 1 } },
//     );
//   }
//   clearRefreshCookie(res);
//   sendSuccess(res, null, 'Signed out');
// });

// export const forgotPassword = asyncHandler(async (req, res) => {
//   const user = await User.findOne({ email: req.body.email });

//   if (user) {
//     const token = generateToken(32);
//     user.passwordResetToken = hashToken(token);
//     user.passwordResetExpires = new Date(Date.now() + RESET_WINDOW_MS);
//     await user.save({ validateBeforeSave: false });

//     try {
//       await sendPasswordResetEmail(user, `${env.clientUrl}/reset-password/${token}`);
//     } catch (err) {
//       console.error('Failed to send reset email:', err.message);
//       user.passwordResetToken = undefined;
//       user.passwordResetExpires = undefined;
//       await user.save({ validateBeforeSave: false });
//     }
//   }

//   // Same response whether or not the account exists, to prevent email enumeration.
//   sendSuccess(res, null, 'If an account exists for that email, a reset link is on its way.');
// });

// export const resetPassword = asyncHandler(async (req, res) => {
//   const user = await User.findOne({
//     passwordResetToken: hashToken(req.params.token),
//     passwordResetExpires: { $gt: new Date() },
//   });
//   if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');

//   user.password = req.body.password;
//   user.passwordResetToken = undefined;
//   user.passwordResetExpires = undefined;
//   user.refreshTokenHash = undefined; // sign out every device
//   user.refreshTokenExpires = undefined;
//   await user.save();

//   clearRefreshCookie(res);
//   sendSuccess(res, null, 'Password updated. You can now sign in.');
// });





import { env } from '../config/env.js';
import Agent from '../models/Agent.js';
import User from '../models/User.js';
import { sendPasswordResetEmail } from '../services/mail.service.js';
import { issueEmailOtp, verifyEmailOtp } from '../services/otp.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from '../utils/cookies.js';
import { sendSuccess } from '../utils/response.js';
import { generateToken, hashToken, signAccessToken } from '../utils/tokens.js';

const RESET_WINDOW_MS = 30 * 60 * 1000;

const startSession = async (res, user) => {
  const refreshToken = generateToken(40);
  user.refreshTokenHash = hashToken(refreshToken);
  user.refreshTokenExpires = new Date(Date.now() + env.jwt.refreshDays * 24 * 60 * 60 * 1000);
  await user.save({ validateBeforeSave: false });
  setRefreshCookie(res, refreshToken);
  return signAccessToken(user._id);
};

export const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, password } = req.body;
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');

  // Optional agent referral code (from ?ref=CODE). Only approved agents' codes are accepted.
  let referral = {};
  if (req.body.referralCode) {
    const agent = await Agent.findOne({ code: req.body.referralCode, status: 'approved' });
    if (!agent) {
      throw new ApiError(422, 'That referral code is not valid', undefined, [
        { field: 'referralCode', message: 'That referral code is not valid' },
      ]);
    }
    referral = { referredBy: agent._id, referralCode: agent.code };
  }

  const user = await User.create({
    firstName,
    lastName,
    email,
    phone,
    password,
    consent: { biometric: true, acceptedAt: new Date() },
    ...referral,
  });
  // No session yet: the student must prove they own the email address with a one-time code first.
  const { sent } = await issueEmailOtp(user);
  sendSuccess(
    res,
    { email: user.email, requiresVerification: true, emailSent: sent },
    'Account created. Check your email for a verification code.',
    201,
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +emailOtpSentAt +emailOtpWindowStart +emailOtpSendCount');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact support.');
  }
  if (!user.emailVerified) {
    // Correct password but unverified email: send a fresh code (unless one was just sent) and ask for it.
    try {
      await issueEmailOtp(user);
    } catch (err) {
      if (err.statusCode !== 429) throw err;
    }
    throw new ApiError(403, 'Please verify your email address to continue. We sent you a code.', {
      code: 'EMAIL_NOT_VERIFIED',
      email: user.email,
    });
  }
  user.lastLoginAt = new Date();
  const accessToken = await startSession(res, user);
  sendSuccess(res, { user, accessToken }, 'Signed in successfully');
});

/** Issues a fresh access token from the httpOnly refresh cookie (the refresh token is not rotated). */
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw new ApiError(401, 'Session not found');

  const user = await User.findOne({
    refreshTokenHash: hashToken(token),
    refreshTokenExpires: { $gt: new Date() },
  });
  if (!user) {
    clearRefreshCookie(res);
    throw new ApiError(401, 'Session expired. Please sign in again');
  }
  if (user.status === 'suspended') {
    clearRefreshCookie(res);
    throw new ApiError(403, 'Your account has been suspended. Please contact support.');
  }
  sendSuccess(res, { accessToken: signAccessToken(user._id) });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    await User.updateOne(
      { refreshTokenHash: hashToken(token) },
      { $unset: { refreshTokenHash: 1, refreshTokenExpires: 1 } },
    );
  }
  clearRefreshCookie(res);
  sendSuccess(res, null, 'Signed out');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });

  if (user) {
    const token = generateToken(32);
    user.passwordResetToken = hashToken(token);
    user.passwordResetExpires = new Date(Date.now() + RESET_WINDOW_MS);
    await user.save({ validateBeforeSave: false });

    try {
      await sendPasswordResetEmail(user, `${env.clientUrl}/reset-password/${token}`);
    } catch (err) {
      console.error('Failed to send reset email:', err.message);
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
    }
  }

  // Same response whether or not the account exists, to prevent email enumeration.
  sendSuccess(res, null, 'If an account exists for that email, a reset link is on its way.');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    passwordResetToken: hashToken(req.params.token),
    passwordResetExpires: { $gt: new Date() },
  });
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');

  user.password = req.body.password;
  if (!user.emailVerified) {
    user.emailVerified = true; // they just proved they own this mailbox
    user.emailVerifiedAt = new Date();
  }
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHash = undefined; // sign out every device
  user.refreshTokenExpires = undefined;
  await user.save();

  clearRefreshCookie(res);
  sendSuccess(res, null, 'Password updated. You can now sign in.');
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const user = await User.findOne({ email }).select('+emailOtpHash +emailOtpExpires +emailOtpAttempts');
  if (!user) throw new ApiError(400, 'This code is invalid or has expired. Please request a new one.');
  if (user.emailVerified) throw new ApiError(409, 'This email is already verified. Please sign in.', { code: 'ALREADY_VERIFIED' });
  if (user.status === 'suspended') throw new ApiError(403, 'Your account has been suspended. Please contact support.');

  await verifyEmailOtp(user, otp);

  user.lastLoginAt = new Date();
  const accessToken = await startSession(res, user);
  sendSuccess(res, { user, accessToken }, 'Email verified. Welcome aboard!');
});

export const resendOtp = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+emailOtpSentAt +emailOtpWindowStart +emailOtpSendCount');
  let sent = true;
  if (user && !user.emailVerified) ({ sent } = await issueEmailOtp(user)); // throws 429 with retryAfter on cooldown

  // Same answer whether or not the account exists or is already verified.
  sendSuccess(res, { emailSent: sent }, 'If that account needs verification, a new code is on its way.');
});
