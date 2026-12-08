import { env } from '../config/env.js';
import Agent from '../models/Agent.js';
import Commission from '../models/Commission.js';
import Liveness from '../models/Liveness.js';
import Payout from '../models/Payout.js';
import StudentCard from '../models/StudentCard.js';
import User from '../models/User.js';
import { commissionNairaFor } from '../services/agent.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { maskedName, oneOf, pageResult, paging, toNaira } from '../utils/query.js';
import { sendSuccess } from '../utils/response.js';

export const agentView = (agent) => ({
  id: agent._id,
  status: agent.status,
  code: agent.code ?? null,
  link: agent.code ? `${env.clientUrl}/register?ref=${agent.code}` : null,
  campus: agent.campus ?? null,
  motivation: agent.motivation ?? null,
  commissionPerCard: commissionNairaFor(agent),
  bank: agent.bank?.accountNumber ? agent.bank : null,
  statusReason: agent.statusReason ?? null,
  approvedAt: agent.approvedAt ?? null,
  createdAt: agent.createdAt,
});

export const getMyAgent = asyncHandler(async (req, res) => {
  const agent = await Agent.findOne({ user: req.user._id });
  sendSuccess(res, { agent: agent ? agentView(agent) : null });
});

export const applyAsAgent = asyncHandler(async (req, res) => {
  const existing = await Agent.findOne({ user: req.user._id });
  if (existing && existing.status !== 'rejected') {
    throw new ApiError(409, existing.status === 'pending' ? 'Your application is already under review.' : 'You already have an agent account.');
  }

  const agent = existing ?? new Agent({ user: req.user._id });
  agent.campus = req.body.campus;
  agent.motivation = req.body.motivation;
  agent.status = 'pending';
  agent.statusReason = undefined;
  await agent.save();
  sendSuccess(res, { agent: agentView(agent) }, 'Application submitted', 201);
});

export const updateBank = asyncHandler(async (req, res) => {
  req.agent.bank = req.body;
  await req.agent.save();
  sendSuccess(res, { agent: agentView(req.agent) }, 'Bank details saved');
});

export const getAgentStats = asyncHandler(async (req, res) => {
  const agent = req.agent;
  const referred = await User.find({ referredBy: agent._id }).select('_id institution department matricNumber level graduationYear dateOfBirth');
  const ids = referred.map((u) => u._id);

  const [verified, cards, earnings] = await Promise.all([
    Liveness.distinct('user', { user: { $in: ids }, status: 'passed' }),
    StudentCard.countDocuments({ user: { $in: ids } }),
    Commission.aggregate([{ $match: { agent: agent._id } }, { $group: { _id: '$status', total: { $sum: '$amount' }, n: { $sum: 1 } } }]),
  ]);
  const sum = Object.fromEntries(earnings.map((e) => [e._id, e.total]));

  sendSuccess(res, {
    ...agentView(agent),
    referrals: ids.length,
    profileComplete: referred.filter((u) => u.institution && u.department && u.matricNumber && u.level && u.graduationYear && u.dateOfBirth).length,
    verified: verified.length,
    cardsIssued: cards,
    conversion: ids.length ? Math.round((cards / ids.length) * 100) : 0,
    earnings: {
      pending: toNaira(sum.pending),
      paid: toNaira(sum.paid),
      total: toNaira((sum.pending ?? 0) + (sum.paid ?? 0)),
    },
  });
});

export const listReferrals = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = { referredBy: req.agent._id };
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit),
    User.countDocuments(filter),
  ]);
  const ids = users.map((u) => u._id);
  const [verified, cards] = await Promise.all([
    Liveness.distinct('user', { user: { $in: ids }, status: 'passed' }),
    StudentCard.find({ user: { $in: ids } }).select('user'),
  ]);
  const verifiedSet = new Set(verified.map(String));
  const cardSet = new Set(cards.map((c) => String(c.user)));

  // Agents see a privacy-safe view: first name + initial, never contact details.
  sendSuccess(res, pageResult(users.map((u) => ({
    id: u._id,
    name: maskedName(u),
    institution: u.institution ?? null,
    joinedAt: u.createdAt,
    stage: cardSet.has(String(u._id)) ? 'paid' : verifiedSet.has(String(u._id)) ? 'verified' : u.isProfileComplete() ? 'profile' : 'registered',
  })), total, p));
});

export const listCommissions = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = { agent: req.agent._id };
  const status = oneOf(req.query.status, ['pending', 'paid', 'cancelled']);
  if (status) filter.status = status;

  const [items, total] = await Promise.all([
    Commission.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate('student', 'firstName lastName'),
    Commission.countDocuments(filter),
  ]);
  sendSuccess(res, pageResult(items.map((c) => ({
    id: c._id, student: maskedName(c.student), amount: toNaira(c.amount), status: c.status, createdAt: c.createdAt, paidAt: c.paidAt ?? null,
  })), total, p));
});

export const listPayouts = asyncHandler(async (req, res) => {
  const p = paging(req.query, 10);
  const filter = { agent: req.agent._id };
  const [items, total] = await Promise.all([
    Payout.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit),
    Payout.countDocuments(filter),
  ]);
  sendSuccess(res, pageResult(items.map((x) => ({
    id: x._id, amount: toNaira(x.amount), commissionCount: x.commissionCount, reference: x.reference, createdAt: x.createdAt,
  })), total, p));
});
