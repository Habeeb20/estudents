import Agent from '../models/Agent.js';
import Commission from '../models/Commission.js';
import Liveness from '../models/Liveness.js';
import Payout from '../models/Payout.js';
import StudentCard from '../models/StudentCard.js';
import User from '../models/User.js';
import { audit } from '../services/audit.service.js';
import { approveAgent, commissionNairaFor } from '../services/agent.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, objectId, oneOf, pageResult, paging, text, toNaira, userSearchFilter } from '../utils/query.js';
import { sendSuccess } from '../utils/response.js';

const fullName = (u) => (u ? `${u.firstName} ${u.lastName}` : 'Deleted user');

const agentRow = (a, stats = {}) => ({
  id: a._id,
  code: a.code ?? null,
  status: a.status,
  campus: a.campus ?? null,
  motivation: a.motivation ?? null,
  statusReason: a.statusReason ?? null,
  commissionPerCard: commissionNairaFor(a),
  customCommission: a.commissionAmount ?? null,
  hasBank: Boolean(a.bank?.accountNumber),
  createdAt: a.createdAt,
  approvedAt: a.approvedAt ?? null,
  user: a.user && { id: a.user._id, name: fullName(a.user), email: a.user.email, phone: a.user.phone, photoUrl: a.user.profilePhoto?.url ?? null },
  referrals: stats.referrals ?? 0,
  pendingEarnings: toNaira(stats.pending),
  paidEarnings: toNaira(stats.paid),
});

const statsFor = async (agentIds) => {
  const [refs, commissions] = await Promise.all([
    User.aggregate([{ $match: { referredBy: { $in: agentIds } } }, { $group: { _id: '$referredBy', n: { $sum: 1 } } }]),
    Commission.aggregate([{ $match: { agent: { $in: agentIds } } }, { $group: { _id: { agent: '$agent', status: '$status' }, total: { $sum: '$amount' } } }]),
  ]);
  const map = new Map(agentIds.map((id) => [String(id), {}]));
  refs.forEach((r) => (map.get(String(r._id)).referrals = r.n));
  commissions.forEach((c) => (map.get(String(c._id.agent))[c._id.status] = c.total));
  return map;
};

export const listAgents = asyncHandler(async (req, res) => {
  const p = paging(req.query);
  const filter = {};
  const status = oneOf(req.query.status, ['pending', 'approved', 'rejected', 'suspended']);
  const search = text(req.query.search);
  if (status) filter.status = status;
  if (search) {
    const ids = await User.find(userSearchFilter(search)).select('_id').limit(200);
    filter.$or = [{ code: new RegExp(escapeRegex(search), 'i') }, { user: { $in: ids.map((u) => u._id) } }];
  }

  const [agents, total] = await Promise.all([
    Agent.find(filter).sort({ createdAt: -1 }).skip((p.page - 1) * p.limit).limit(p.limit).populate('user', 'firstName lastName email phone profilePhoto.url'),
    Agent.countDocuments(filter),
  ]);
  const stats = await statsFor(agents.map((a) => a._id));
  sendSuccess(res, pageResult(agents.map((a) => agentRow(a, stats.get(String(a._id)))), total, p));
});

export const getAgent = asyncHandler(async (req, res) => {
  const agent = await Agent.findById(objectId(req.params.id)).populate('user', 'firstName lastName email phone profilePhoto.url');
  if (!agent) throw new ApiError(404, 'Agent not found');

  const [stats, referred, commissions, payouts] = await Promise.all([
    statsFor([agent._id]),
    User.find({ referredBy: agent._id }).sort({ createdAt: -1 }).limit(20),
    Commission.find({ agent: agent._id }).sort({ createdAt: -1 }).limit(20).populate('student', 'firstName lastName email'),
    Payout.find({ agent: agent._id }).sort({ createdAt: -1 }).limit(10),
  ]);
  const ids = referred.map((u) => u._id);
  const [verified, cards] = await Promise.all([
    Liveness.distinct('user', { user: { $in: ids }, status: 'passed' }),
    StudentCard.find({ user: { $in: ids } }).select('user'),
  ]);
  const verifiedSet = new Set(verified.map(String));
  const cardSet = new Set(cards.map((c) => String(c.user)));

  sendSuccess(res, {
    agent: { ...agentRow(agent, stats.get(String(agent._id))), bank: agent.bank?.accountNumber ? agent.bank : null },
    referrals: referred.map((u) => ({
      id: u._id, name: fullName(u), email: u.email, institution: u.institution ?? null, joinedAt: u.createdAt,
      stage: cardSet.has(String(u._id)) ? 'paid' : verifiedSet.has(String(u._id)) ? 'verified' : u.isProfileComplete() ? 'profile' : 'registered',
    })),
    commissions: commissions.map((c) => ({
      id: c._id, student: fullName(c.student), amount: toNaira(c.amount), status: c.status, cancelReason: c.cancelReason ?? null, createdAt: c.createdAt, paidAt: c.paidAt ?? null,
    })),
    payouts: payouts.map((x) => ({ id: x._id, amount: toNaira(x.amount), commissionCount: x.commissionCount, reference: x.reference, createdAt: x.createdAt })),
  });
});

/** Admin adds an agent directly (the user must already have an account). */
export const createAgent = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) throw new ApiError(404, 'No account exists with that email. Ask them to register first.');

  let agent = await Agent.findOne({ user: user._id });
  if (agent?.status === 'approved') throw new ApiError(409, 'This user is already an approved agent.');
  agent ??= new Agent({ user: user._id });
  if (req.body.commissionAmount !== undefined) agent.commissionAmount = req.body.commissionAmount;
  await approveAgent(agent, req.user._id);

  await audit(req, 'agent.create', { type: 'Agent', id: agent._id, label: user.email }, { code: agent.code });
  sendSuccess(res, { id: agent._id, code: agent.code }, 'Agent approved', 201);
});

export const setAgentStatus = asyncHandler(async (req, res) => {
  const agent = await Agent.findById(objectId(req.params.id)).populate('user', 'email');
  if (!agent) throw new ApiError(404, 'Agent not found');

  const { status, reason } = req.body;
  if (status === 'approved') {
    await approveAgent(agent, req.user._id);
  } else {
    agent.status = status;
    agent.statusReason = reason;
    await agent.save();
  }
  await audit(req, `agent.${status}`, { type: 'Agent', id: agent._id, label: agent.user?.email }, { reason });
  sendSuccess(res, { id: agent._id, status: agent.status, code: agent.code ?? null }, `Agent ${status}`);
});

export const setAgentCommission = asyncHandler(async (req, res) => {
  const agent = await Agent.findById(objectId(req.params.id)).populate('user', 'email');
  if (!agent) throw new ApiError(404, 'Agent not found');

  const { commissionAmount } = req.body;
  agent.commissionAmount = commissionAmount ?? undefined; // null clears the override
  await agent.save();
  await audit(req, 'agent.commission_rate', { type: 'Agent', id: agent._id, label: agent.user?.email }, { commissionAmount });
  sendSuccess(res, { commissionPerCard: commissionNairaFor(agent), customCommission: agent.commissionAmount ?? null }, 'Commission updated');
});

/** Marks every pending commission of an agent as paid and records the payout. */
export const createPayout = asyncHandler(async (req, res) => {
  const agent = await Agent.findById(objectId(req.params.id)).populate('user', 'email');
  if (!agent) throw new ApiError(404, 'Agent not found');
  if (!agent.bank?.accountNumber) throw new ApiError(400, 'This agent has not added bank details yet.');

  const payout = await Payout.create({
    agent: agent._id,
    reference: req.body.reference,
    paidBy: req.user._id,
    bankSnapshot: agent.bank,
  });

  // Claim pending commissions atomically so two admins cannot pay the same ones twice.
  await Commission.updateMany({ agent: agent._id, status: 'pending' }, { $set: { status: 'paid', paidAt: new Date(), payout: payout._id } });
  const paid = await Commission.aggregate([{ $match: { payout: payout._id } }, { $group: { _id: null, total: { $sum: '$amount' }, n: { $sum: 1 } } }]);

  if (!paid[0]) {
    await payout.deleteOne();
    throw new ApiError(409, 'This agent has no pending commissions to pay.');
  }
  payout.amount = paid[0].total;
  payout.commissionCount = paid[0].n;
  await payout.save();

  await audit(req, 'agent.payout', { type: 'Agent', id: agent._id, label: agent.user?.email }, { amount: toNaira(payout.amount), commissions: payout.commissionCount, reference: payout.reference });
  sendSuccess(res, { amount: toNaira(payout.amount), commissionCount: payout.commissionCount }, 'Payout recorded', 201);
});

export const cancelCommission = asyncHandler(async (req, res) => {
  const commission = await Commission.findOneAndUpdate(
    { _id: objectId(req.params.id), status: 'pending' },
    { $set: { status: 'cancelled', cancelReason: req.body.reason } },
    { new: true },
  ).populate('agent', 'code');
  if (!commission) throw new ApiError(409, 'Only pending commissions can be cancelled.');

  await audit(req, 'commission.cancel', { type: 'Commission', id: commission._id, label: commission.agent?.code }, { reason: req.body.reason, amount: toNaira(commission.amount) });
  sendSuccess(res, { id: commission._id, status: commission.status }, 'Commission cancelled');
});
