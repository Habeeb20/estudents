// import crypto from 'node:crypto';
// import { env } from '../config/env.js';
// import Liveness from '../models/Liveness.js';
// import Payment from '../models/Payment.js';
// import StudentCard from '../models/StudentCard.js';
// import User from '../models/User.js';
// import { verifyTransaction } from './paystack.service.js';
// import { getSignedLivenessUrl } from './upload.service.js';
// import ApiError from '../utils/ApiError.js';

// const generateCardNumber = () =>
//   Array.from({ length: 12 }, () => crypto.randomInt(0, 10)).join('');

// const computeExpiry = (user) => {
//   const oneYear = new Date();
//   oneYear.setMonth(oneYear.getMonth() + env.card.validityMonths);
//   if (!user.graduationYear) return oneYear;
//   const graduationCap = new Date(Date.UTC(user.graduationYear, 11, 31));
//   return graduationCap < oneYear ? graduationCap : oneYear;
// };

// const holderSnapshot = (user) => ({
//   fullName: `${user.firstName} ${user.lastName}`,
//   institution: user.institution,
//   department: user.department,
//   matricNumber: user.matricNumber,
//   level: user.level,
// });

// /** Idempotent: returns the existing card when one was already issued for the user. */
// export const issueCard = async (payment) => {
//   const existing = await StudentCard.findOne({ user: payment.user });
//   if (existing) return existing;

//   const user = await User.findById(payment.user);
//   const liveness = await Liveness.findOne({ user: user._id, status: 'passed' }).sort({ completedAt: -1 });

//   for (let attempt = 0; attempt < 5; attempt += 1) {
//     try {
//       return await StudentCard.create({
//         user: user._id,
//         cardNumber: generateCardNumber(),
//         status: liveness ? 'active' : 'awaiting_liveness',
//         payment: payment._id,
//         liveness: liveness?._id,
//         holder: holderSnapshot(user),
//         expiresAt: computeExpiry(user),
//       });
//     } catch (err) {
//       if (err.code !== 11000) throw err;
//       const raced = await StudentCard.findOne({ user: user._id });
//       if (raced) return raced; // another request issued it first
//     }
//   }
//   throw new ApiError(500, 'Could not generate a unique card number. Please contact support.');
// };

// /** Verifies a payment with Paystack and issues the card. Safe to call from callback + webhook. */
// export const confirmPayment = async (reference) => {
//   const payment = await Payment.findOne({ reference });
//   if (!payment) throw new ApiError(404, 'Payment not found');

//   if (payment.status === 'success') {
//     return { payment, card: await StudentCard.findOne({ user: payment.user }) };
//   }

//   const data = await verifyTransaction(reference);

//   if (data.status !== 'success') {
//     if (data.status === 'failed' || data.status === 'abandoned') {
//       payment.status = data.status;
//       await payment.save();
//     }
//     return { payment, card: null };
//   }

//   if (data.amount !== payment.amount || data.currency !== 'NGN') {
//     payment.status = 'failed';
//     payment.failureReason = 'Amount mismatch';
//     await payment.save();
//     throw new ApiError(400, 'Payment amount does not match the card fee');
//   }

//   // Atomic claim so the callback and the webhook cannot both process the same payment.
//   const claimed = await Payment.findOneAndUpdate(
//     { _id: payment._id, status: { $ne: 'success' } },
//     {
//       $set: {
//         status: 'success',
//         paidAt: data.paid_at ? new Date(data.paid_at) : new Date(),
//         channel: data.channel,
//         paystackTransactionId: String(data.id),
//       },
//     },
//     { new: true },
//   );

//   const finalPayment = claimed ?? (await Payment.findById(payment._id));
//   const card = await issueCard(finalPayment);
//   return { payment: finalPayment, card };
// };

// const statusOf = (card) => {
//   if (!card) return 'not_issued';
//   if (card.status === 'active' && card.expiresAt < new Date()) return 'expired';
//   return card.status;
// };

// export const getCardView = async (user) => {
//   const card = await StudentCard.findOne({ user: user._id });
//   const latestPassed = await Liveness.findOne({ user: user._id, status: 'passed' }).sort({ completedAt: -1 });
//   const liveness = card?.liveness ? await Liveness.findById(card.liveness) : latestPassed;

//   const holder = card?.holder?.fullName
//     ? card.holder
//     : {
//         fullName: `${user.firstName} ${user.lastName}`,
//         institution: user.institution,
//         department: user.department,
//         matricNumber: user.matricNumber,
//         level: user.level,
//       };

//   return {
//     status: statusOf(card),
//     fee: { amount: env.card.feeNgn, currency: 'NGN' },
//     requirements: {
//       profileComplete: user.isProfileComplete(),
//       photoUploaded: Boolean(user.profilePhoto?.url),
//       livenessPassed: Boolean(latestPassed),
//     },
//     card: {
//       ...holder,
//       profilePicture:card?.holder?.profilePicture ?? user.profilePhoto?.url,
//       cardNumber: card?.cardNumber ?? null,
//       issuedAt: card?.issuedAt ?? null,
//       expiresAt: card?.expiresAt ?? null,
//       photoUrl: getSignedLivenessUrl(liveness?.image?.publicId),
//       faceVerified: Boolean(liveness),
//     },
//   };
// };


// /** True once the card is issued and verified; identity data and photo are frozen from then on. */
// export const isCardLocked = async (userId) => {
//   const card = await StudentCard.findOne({ user: userId });
//   return Boolean(card && card.status !== 'awaiting_liveness');
// };




import crypto from 'node:crypto';
import { env } from '../config/env.js';
import Liveness from '../models/Liveness.js';
import Payment from '../models/Payment.js';
import StudentCard from '../models/StudentCard.js';
import User from '../models/User.js';
import { verifyTransaction } from './paystack.service.js';
import { getSignedLivenessUrl } from './upload.service.js';
import ApiError from '../utils/ApiError.js';
import { recordCommission } from './agent.service.js';

const generateCardNumber = () =>
  Array.from({ length: 12 }, () => crypto.randomInt(0, 10)).join('');

const computeExpiry = (user) => {
  const oneYear = new Date();
  oneYear.setMonth(oneYear.getMonth() + env.card.validityMonths);
  if (!user.graduationYear) return oneYear;
  const graduationCap = new Date(Date.UTC(user.graduationYear, 11, 31));
  return graduationCap < oneYear ? graduationCap : oneYear;
};

const holderSnapshot = (user) => ({
  fullName: `${user.firstName} ${user.lastName}`,
  institution: user.institution,
  department: user.department,
  matricNumber: user.matricNumber,
  level: user.level,
});

/** Idempotent: returns the existing card when one was already issued for the user. */
export const issueCard = async (payment) => {
  const existing = await StudentCard.findOne({ user: payment.user });
  if (existing) return existing;

  const user = await User.findById(payment.user);
  const liveness = await Liveness.findOne({ user: user._id, status: 'passed' }).sort({ completedAt: -1 });

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await StudentCard.create({
        user: user._id,
        cardNumber: generateCardNumber(),
        status: liveness ? 'active' : 'awaiting_liveness',
        payment: payment._id,
        liveness: liveness?._id,
        holder: holderSnapshot(user),
        expiresAt: computeExpiry(user),
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      const raced = await StudentCard.findOne({ user: user._id });
      if (raced) return raced; // another request issued it first
    }
  }
  throw new ApiError(500, 'Could not generate a unique card number. Please contact support.');
};

/** Verifies a payment with Paystack and issues the card. Safe to call from callback + webhook. */
export const confirmPayment = async (reference) => {
  const payment = await Payment.findOne({ reference });
  if (!payment) throw new ApiError(404, 'Payment not found');

  if (payment.status === 'success') {
    await recordCommission(payment); // idempotent: heals a crash between "paid" and "commission"
    return { payment, card: await StudentCard.findOne({ user: payment.user }) };
  }

  const data = await verifyTransaction(reference);

  if (data.status !== 'success') {
    if (data.status === 'failed' || data.status === 'abandoned') {
      payment.status = data.status;
      await payment.save();
    }
    return { payment, card: null };
  }

  if (data.amount !== payment.amount || data.currency !== 'NGN') {
    payment.status = 'failed';
    payment.failureReason = 'Amount mismatch';
    await payment.save();
    throw new ApiError(400, 'Payment amount does not match the card fee');
  }

  // Atomic claim so the callback and the webhook cannot both process the same payment.
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: 'success' } },
    {
      $set: {
        status: 'success',
        paidAt: data.paid_at ? new Date(data.paid_at) : new Date(),
        channel: data.channel,
        paystackTransactionId: String(data.id),
      },
    },
    { new: true },
  );

  const finalPayment = claimed ?? (await Payment.findById(payment._id));
  const card = await issueCard(finalPayment);
  await recordCommission(finalPayment);
  return { payment: finalPayment, card };
};

const statusOf = (card) => {
  if (!card) return 'not_issued';
  if (card.status === 'active' && card.expiresAt < new Date()) return 'expired';
  return card.status;
};

export const getCardView = async (user) => {
  const card = await StudentCard.findOne({ user: user._id });
  const latestPassed = await Liveness.findOne({ user: user._id, status: 'passed' }).sort({ completedAt: -1 });
  const liveness = card?.liveness ? await Liveness.findById(card.liveness) : latestPassed;

  const holder = card?.holder?.fullName
    ? card.holder
    : {
        fullName: `${user.firstName} ${user.lastName}`,
        institution: user.institution,
        department: user.department,
        matricNumber: user.matricNumber,
        level: user.level,
      };

  return {
    status: statusOf(card),
    fee: { amount: env.card.feeNgn, currency: 'NGN' },
    requirements: {
      profileComplete: user.isProfileComplete(),
      photoUploaded: Boolean(user.profilePhoto?.url),
      livenessPassed: Boolean(latestPassed),
    },
    card: {
      ...holder,
      cardNumber: card?.cardNumber ?? null,
      issuedAt: card?.issuedAt ?? null,
      expiresAt: card?.expiresAt ?? null,
      photoUrl: getSignedLivenessUrl(liveness?.image?.publicId),
      faceVerified: Boolean(liveness),
    },
  };
};

/** True once the card is issued and verified; identity data and photo are frozen from then on. */
export const isCardLocked = async (userId) => {
  const card = await StudentCard.findOne({ user: userId });
  return Boolean(card && card.status !== 'awaiting_liveness');
};
