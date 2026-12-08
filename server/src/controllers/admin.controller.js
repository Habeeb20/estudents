import Agent from '../models/Agent.js';
import AuditLog from '../models/AuditLog.js';
import Commission from '../models/Commission.js';
import Liveness from '../models/Liveness.js';
import Payment from '../models/Payment.js';
import StudentCard from '../models/StudentCard.js';
import User from '../models/User.js';
import { audit } from '../services/audit.service.js';
import { confirmPayment } from '../services/card.service.js';
import { getSignedLivenessUrl } from '../services/upload.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, objectId, oneOf, pageResult, paging, text, toNaira, userSearchFilter } from '../utils/query.js';
import { sendSuccess } from '../utils/response.js';

const DAYS = 30;
const fillSeries = (raw, start) => {
  const map = new Map(raw.map((r) => [r._id, r.value]));
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    return { date, value: map.get(date) ?? 0 };
  });
};
const day = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: field } });
const fullName = (u) => (u ? `${u.firstName} ${u.lastName}` : 'Deleted user');
const userBrief = (u) => (u ? { id: u._id, name: fullName(u), email: u.email, photoUrl: u.profilePhoto?.url ?? null } : null);

// ------------------------------------------------------------------ stats
export const getStats = asyncHandler(async (_req, res) => {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (DAYS - 1));
  const students = { role: 'student' };
  const complete = { ...students, institution: { $ne: null }, department: { $ne: null }, matricNumber: { $ne: null }, level: { $ne: null }, graduationYear: { $ne: null }, dateOfBirth: { $ne: null } };

  const [
    totalStudents, verifiedEmails, suspendedStudents, profileComplete, withPhoto, verifiedIds, cardGroups, expiredCards,
    revenueAll, revenue30, signupsRaw, revenueRaw, livenessRaw, recentUsers, recentPayments,
    agentGroups, commissionGroups, referredStudents,
  ] = await Promise.all([
    User.countDocuments(students),
    User.countDocuments({ ...students, emailVerified: true }),
    User.countDocuments({ ...students, status: 'suspended' }),
    User.countDocuments(complete),
    User.countDocuments({ ...students, 'profilePhoto.url': { $ne: null } }),
    Liveness.distinct('user', { status: 'passed' }),
    StudentCard.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    StudentCard.countDocuments({ status: 'active', expiresAt: { $lt: new Date() } }),
    Payment.aggregate([{ $match: { status: 'success' } }, { $group: { _id: null, total: { $sum: '$amount' }, n: { $sum: 1 } } }]),
    Payment.aggregate([{ $match: { status: 'success', paidAt: { $gte: start } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    User.aggregate([{ $match: { ...students, createdAt: { $gte: start } } }, { $group: { _id: day('$createdAt'), value: { $sum: 1 } } }]),
    Payment.aggregate([{ $match: { status: 'success', paidAt: { $gte: start } } }, { $group: { _id: day('$paidAt'), value: { $sum: '$amount' } } }]),
    Liveness.aggregate([{ $match: { createdAt: { $gte: start }, status: { $in: ['passed', 'failed'] } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    User.find(students).sort({ createdAt: -1 }).limit(5),
    Payment.find({ status: 'success' }).sort({ paidAt: -1 }).limit(5).populate('user', 'firstName lastName email'),
    Agent.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Commission.aggregate([{ $group: { _id: '$status', total: { $sum: '$amount' }, n: { $sum: 1 } } }]),
    User.countDocuments({ referredBy: { $ne: null } }),
  ]);

  const cards = Object.fromEntries(cardGroups.map((g) => [g._id, g.n]));
  const liveness = Object.fromEntries(livenessRaw.map((g) => [g._id, g.n]));
  const agents = Object.fromEntries(agentGroups.map((g) => [g._id, g.n]));
  const commissions = Object.fromEntries(commissionGroups.map((g) => [g._id, g.total]));
  const paidCards = Object.values(cards).reduce((a, b) => a + b, 0);

  sendSuccess(res, {
    totals: {
      students: totalStudents,
      suspendedStudents,
      activeCards: Math.max(0, (cards.active ?? 0) - expiredCards),
      awaitingCards: cards.awaiting_liveness ?? 0,
      suspendedCards: cards.suspended ?? 0,
      expiredCards,
      revenue: toNaira(revenueAll[0]?.total),
      revenue30d: toNaira(revenue30[0]?.total),
      paidPayments: revenueAll[0]?.n ?? 0,
      referredStudents,
      agentsApproved: agents.approved ?? 0,
      agentsPending: agents.pending ?? 0,
      commissionsPending: toNaira(commissions.pending),
      commissionsPaid: toNaira(commissions.paid),
    },
    funnel: [
      { key: 'registered', label: 'Registered', value: totalStudents },
      { key: 'email', label: 'Email verified', value: verifiedEmails },
      { key: 'profile', label: 'Profile complete', value: profileComplete },
      { key: 'photo', label: 'Photo uploaded', value: withPhoto },
      { key: 'liveness', label: 'Face verified', value: verifiedIds.length },
      { key: 'card', label: 'Card issued', value: paidCards },
    ],
    signups: fillSeries(signupsRaw, start),
    revenue: fillSeries(revenueRaw, start).map((p) => ({ ...p, value: toNaira(p.value) })),
    liveness: { passed: liveness.passed ?? 0, failed: liveness.failed ?? 0 },
    recentUsers: recentUsers.map((u) => ({ ...userBrief(u), createdAt: u.createdAt })),
    recentPayments: recentPayments.map((p) => ({ id: p._id, reference: p.reference, amount: toNaira(p.amount), paidAt: p.paidAt, user: userBrief(p.user) })),
  });
});

// ------------------------------------------------------------------ users
const userRow = (u, card) => ({
  id: u._id,
  firstName: u.firstName,
  lastName: u.lastName,
  email: u.email,
  phone: u.phone,
  institution: u.institution ?? null,
  matricNumber: u.matricNumber ?? null,
  role: u.role,
  status: u.status,
  emailVerified: Boolean(u.emailVerified),
  photoUrl: u.profilePhoto?.url ?? null,
  referredBy: Boolean(u.referredBy),
  createdAt: u.createdAt,
  lastLoginAt: u.lastLoginAt ?? null,
  card: card ? { id: card._id, status: card.status, cardNumber: card.cardNumber } : null,
});

export const listUsers = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = {};
  const role = oneOf(req.query.role, ['student', 'admin']);
  const status = oneOf(req.query.status, ['active', 'suspended']);
  const search = text(req.query.search);
  const cardFilter = oneOf(req.query.card, ['issued', 'none']);
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) Object.assign(filter, userSearchFilter(search));
  if (cardFilter) {
    const ids = await StudentCard.distinct('user');
    filter._id = cardFilter === 'issued' ? { $in: ids } : { $nin: ids };
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit),
    User.countDocuments(filter),
  ]);
  const cards = await StudentCard.find({ user: { $in: users.map((u) => u._id) } }).select('status cardNumber user');
  const byUser = new Map(cards.map((c) => [String(c.user), c]));

  sendSuccess(res, pageResult(users.map((u) => userRow(u, byUser.get(String(u._id)))), total, p));
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(objectId(req.params.id)).populate({ path: 'referredBy', select: 'code user', populate: { path: 'user', select: 'firstName lastName' } });
  if (!user) throw new ApiError(404, 'User not found');

  const [card, attempts, payments] = await Promise.all([
    StudentCard.findOne({ user: user._id }),
    Liveness.find({ user: user._id }).sort({ createdAt: -1 }).limit(10),
    Payment.find({ user: user._id }).sort({ createdAt: -1 }).limit(10),
  ]);

  await audit(req, 'user.view', { type: 'User', id: user._id, label: user.email }, { includesBiometrics: attempts.some((a) => a.image?.publicId) });

  sendSuccess(res, {
    user: {
      ...userRow(user, card),
      department: user.department ?? null,
      level: user.level ?? null,
      graduationYear: user.graduationYear ?? null,
      dateOfBirth: user.dateOfBirth ?? null,
      suspendedReason: user.suspendedReason ?? null,
      suspendedAt: user.suspendedAt ?? null,
      consentAcceptedAt: user.consent?.acceptedAt ?? null,
      referral: user.referredBy ? { agentId: user.referredBy._id, code: user.referredBy.code, agentName: fullName(user.referredBy.user) } : null,
    },
    card: card && {
      id: card._id, cardNumber: card.cardNumber, status: card.status, issuedAt: card.issuedAt, expiresAt: card.expiresAt, suspendedReason: card.suspendedReason ?? null,
    },
    liveness: attempts.map((a) => ({
      id: a._id, status: a.status, similarity: a.similarity ?? null, distance: a.distance ?? null, failureReason: a.failureReason ?? null,
      challenges: a.challenges, createdAt: a.createdAt, completedAt: a.completedAt ?? null,
      imageUrl: a.status !== 'failed' && a.image?.publicId ? getSignedLivenessUrl(a.image.publicId) : null,
    })),
    payments: payments.map((p) => ({ id: p._id, reference: p.reference, amount: toNaira(p.amount), status: p.status, paidAt: p.paidAt ?? null, createdAt: p.createdAt })),
  });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const target = await User.findById(objectId(req.params.id));
  if (!target) throw new ApiError(404, 'User not found');
  if (target.role !== 'student') throw new ApiError(403, 'Admin accounts can only be managed from the command line.');

  const { status, reason } = req.body;
  target.status = status;
  target.suspendedReason = status === 'suspended' ? reason : undefined;
  target.suspendedAt = status === 'suspended' ? new Date() : undefined;
  if (status === 'suspended') {
    target.refreshTokenHash = undefined; // sign them out everywhere
    target.refreshTokenExpires = undefined;
  }
  await target.save({ validateBeforeSave: false });

  await audit(req, status === 'suspended' ? 'user.suspend' : 'user.reactivate', { type: 'User', id: target._id, label: target.email }, { reason });
  sendSuccess(res, { id: target._id, status: target.status }, status === 'suspended' ? 'Account suspended' : 'Account reactivated');
});

// ------------------------------------------------------------------ cards
const cardStatus = (c) => (c.status === 'active' && c.expiresAt < new Date() ? 'expired' : c.status);

export const listCards = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = {};
  const status = oneOf(req.query.status, ['active', 'awaiting_liveness', 'suspended', 'expired']);
  const search = text(req.query.search);
  if (status === 'expired') Object.assign(filter, { status: 'active', expiresAt: { $lt: new Date() } });
  else if (status === 'active') Object.assign(filter, { status: 'active', expiresAt: { $gte: new Date() } });
  else if (status) filter.status = status;
  if (search) {
    const ids = await User.find(userSearchFilter(search)).select('_id').limit(200);
    filter.$or = [{ cardNumber: new RegExp(escapeRegex(search), 'i') }, { user: { $in: ids.map((u) => u._id) } }];
  }

  const [cards, total] = await Promise.all([
    StudentCard.find(filter).sort({ issuedAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate('user', 'firstName lastName email profilePhoto.url'),
    StudentCard.countDocuments(filter),
  ]);

  sendSuccess(res, pageResult(cards.map((c) => ({
    id: c._id, cardNumber: c.cardNumber, status: cardStatus(c), holder: c.holder, issuedAt: c.issuedAt, expiresAt: c.expiresAt,
    suspendedReason: c.suspendedReason ?? null, user: userBrief(c.user),
  })), total, p));
});

export const setCardStatus = asyncHandler(async (req, res) => {
  const card = await StudentCard.findById(objectId(req.params.id));
  if (!card) throw new ApiError(404, 'Card not found');

  const { status, reason } = req.body;
  if (status === 'suspended') {
    card.status = 'suspended';
    card.suspendedReason = reason;
    card.suspendedAt = new Date();
  } else {
    card.status = card.liveness ? 'active' : 'awaiting_liveness';
    card.suspendedReason = undefined;
    card.suspendedAt = undefined;
  }
  await card.save();

  await audit(req, status === 'suspended' ? 'card.suspend' : 'card.reactivate', { type: 'Card', id: card._id, label: card.cardNumber }, { reason });
  sendSuccess(res, { id: card._id, status: card.status }, status === 'suspended' ? 'Card suspended' : 'Card reactivated');
});

// ------------------------------------------------------------------ payments
export const listPayments = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = {};
  const status = oneOf(req.query.status, ['pending', 'success', 'failed', 'abandoned']);
  const search = text(req.query.search);
  const from = new Date(req.query.from);
  const to = new Date(req.query.to);
  if (status) filter.status = status;
  if (!Number.isNaN(from.getTime())) filter.createdAt = { ...filter.createdAt, $gte: from };
  if (!Number.isNaN(to.getTime())) filter.createdAt = { ...filter.createdAt, $lte: new Date(to.getTime() + 864e5 - 1) };
  if (search) {
    const ids = await User.find(userSearchFilter(search)).select('_id').limit(200);
    filter.$or = [{ reference: new RegExp(escapeRegex(search), 'i') }, { user: { $in: ids.map((u) => u._id) } }];
  }

  const [payments, total, sum] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate('user', 'firstName lastName email profilePhoto.url'),
    Payment.countDocuments(filter),
    Payment.aggregate([{ $match: { ...filter, status: 'success' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
  ]);

  sendSuccess(res, {
    ...pageResult(payments.map((x) => ({
      id: x._id, reference: x.reference, amount: toNaira(x.amount), status: x.status, channel: x.channel ?? null,
      paidAt: x.paidAt ?? null, createdAt: x.createdAt, user: userBrief(x.user),
    })), total, p),
    successfulTotal: toNaira(sum[0]?.total),
  });
});

/** Asks Paystack again and issues the card if the money arrived (e.g. the webhook was missed). */
export const requeryPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(objectId(req.params.id));
  if (!payment) throw new ApiError(404, 'Payment not found');

  const result = await confirmPayment(payment.reference);
  await audit(req, 'payment.requery', { type: 'Payment', id: payment._id, label: payment.reference }, { status: result.payment.status, cardIssued: Boolean(result.card) });
  sendSuccess(res, { status: result.payment.status, cardIssued: Boolean(result.card) }, 'Payment checked with Paystack');
});

// ------------------------------------------------------------------ face checks
export const listLiveness = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = {};
  const status = oneOf(req.query.status, ['passed', 'failed', 'expired', 'pending']);
  if (status) filter.status = status;
  if (/^[a-f0-9]{24}$/.test(String(req.query.user ?? ''))) filter.user = req.query.user;

  const [items, total] = await Promise.all([
    Liveness.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate('user', 'firstName lastName email profilePhoto.url'),
    Liveness.countDocuments(filter),
  ]);

  // Images are deliberately not included in lists. They are only shown on a user's detail page (which is audited).
  sendSuccess(res, pageResult(items.map((a) => ({
    id: a._id, status: a.status, similarity: a.similarity ?? null, distance: a.distance ?? null, failureReason: a.failureReason ?? null,
    challenges: a.challenges, createdAt: a.createdAt, completedAt: a.completedAt ?? null, user: userBrief(a.user),
  })), total, p));
});

// ------------------------------------------------------------------ audit log
export const listAuditLogs = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = {};
  const action = text(req.query.action, 40);
  if (/^[a-z_.]+$/.test(action)) filter.action = new RegExp(`^${escapeRegex(action)}`);

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate('admin', 'firstName lastName email'),
    AuditLog.countDocuments(filter),
  ]);

  sendSuccess(res, pageResult(logs.map((l) => ({
    id: l._id, action: l.action, targetType: l.targetType ?? null, targetLabel: l.targetLabel ?? null, targetId: l.targetId ?? null,
    meta: l.meta ?? null, ip: l.ip ?? null, createdAt: l.createdAt, admin: l.admin ? { name: fullName(l.admin), email: l.admin.email } : null,
  })), total, p));
});
