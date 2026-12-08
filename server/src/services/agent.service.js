import crypto from 'node:crypto';
import { env } from '../config/env.js';
import Agent from '../models/Agent.js';
import Commission from '../models/Commission.js';
import User from '../models/User.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid misreading

/** 8 characters: up to 4 letters of the first name + random characters. */
export const generateAgentCode = async (firstName = '') => {
  const base = firstName.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const random = Array.from({ length: 8 - base.length }, () => ALPHABET[crypto.randomInt(0, ALPHABET.length)]).join('');
    const code = `${base}${random}`;
    if (!(await Agent.exists({ code }))) return code;
  }
  throw new Error('Could not generate a unique referral code');
};

/** Approves an agent and gives them a referral code the first time. */
export const approveAgent = async (agent, adminId) => {
  if (!agent.code) {
    const user = await User.findById(agent.user).select('firstName');
    agent.code = await generateAgentCode(user?.firstName);
  }
  agent.status = 'approved';
  agent.statusReason = undefined;
  agent.approvedAt = new Date();
  agent.approvedBy = adminId;
  await agent.save();
  return agent;
};

/** Effective commission in naira for one paid card. */
export const commissionNairaFor = (agent) => agent.commissionAmount ?? env.agent.commissionNgn;

/**
 * Called after a card payment succeeds. Creates one commission for the referring agent.
 * Idempotent (unique payment index), and never throws so it cannot break payment handling.
 */
export const recordCommission = async (payment) => {
  try {
    const student = await User.findById(payment.user).select('referredBy phone');
    if (!student?.referredBy) return null;

    const agent = await Agent.findById(student.referredBy).populate('user', 'phone');
    if (!agent || agent.status !== 'approved') return null;

    // Basic self-referral guard: an agent earns nothing from an account that shares their phone number.
    if (String(agent.user?._id) === String(student._id) || (agent.user?.phone && agent.user.phone === student.phone)) {
      return null;
    }

    return await Commission.create({
      agent: agent._id,
      student: student._id,
      payment: payment._id,
      amount: commissionNairaFor(agent) * 100,
    });
  } catch (err) {
    if (err.code !== 11000) console.error('Commission recording failed:', err.message);
    return null;
  }
};
