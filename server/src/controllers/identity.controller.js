import crypto from 'crypto';
import IdentityVerification from '../models/IdentityVerification.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { VerifyngError, verifyIdentity } from '../services/verifyng.service.js';

const DAILY_ATTEMPTS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

// The docs only show the NIN payload. Confirm the BVN, voter's card and passport
// field names and check keys in the sandbox and adjust here if they differ.
const ID_TYPES = {
  nin: { label: 'NIN', checkKey: 'nin', field: 'nin', pattern: /^\d{11}$/, hint: 'A NIN has 11 digits.' },
  bvn: { label: 'BVN', checkKey: 'bvn', field: 'bvn', pattern: /^\d{11}$/, hint: 'A BVN has 11 digits.' },
  voters_card: {
    label: 'Voter’s card',
    checkKey: 'voters_card',
    field: 'voters_card',
    pattern: /^[A-Z0-9]{19}$/,
    hint: 'A voter’s card number (VIN) has 19 characters.',
  },
  passport: {
    label: 'International passport',
    checkKey: 'passport',
    field: 'passport_number',
    pattern: /^[A-Z0-9]{8,9}$/,
    hint: 'Enter your passport number, for example A12345678.',
  },
};

const REASONS = {
  NAME_MISMATCH: 'The name on this ID doesn’t match your profile. Update your profile so your first and last name match your ID exactly, then try again.',
  DOB_MISMATCH: 'The date of birth on this ID doesn’t match your profile. Correct it in your profile, then try again.',
  NOT_FOUND: 'We couldn’t verify this number. Check it carefully and try again.',
  IN_REVIEW: 'This verification needs a manual check and isn’t confirmed yet. You can try again later.',
};

// Problems on our side of the integration: never shown to students, only logged.
const INFRA_CODES = new Set([
  'MISSING_HEADERS',
  'INVALID_CLIENT_KEY',
  'INVALID_SIGNATURE',
  'TIMESTAMP_DRIFT',
  'INSUFFICIENT_BALANCE',
  'QUOTA_EXCEEDED',
  'ACCOUNT_SUSPENDED',
]);

/* ---------- helpers ---------- */

const hashId = (type, number) => {
  if (!process.env.ID_HASH_SECRET) throw new Error('ID_HASH_SECRET is not set');
  return crypto.createHmac('sha256', process.env.ID_HASH_SECRET).update(`${type}:${number}`).digest('hex');
};

const maskId = (number) => `${'•'.repeat(Math.max(number.length - 4, 0))}${number.slice(-4)}`;

const tokens = (value = '') =>
  String(value)
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^A-Z]+/)
    .filter(Boolean);

/** Every part of the student's first and last name must appear somewhere on the ID (order doesn't matter). */
function namesMatch(user, holder) {
  const onId = new Set([
    ...tokens(holder.firstName),
    ...tokens(holder.lastName),
    ...tokens(holder.middleName),
    ...tokens(holder.fullName),
  ]);
  const needed = [...tokens(user.firstName), ...tokens(user.lastName)];
  return needed.length > 0 && needed.every((part) => onId.has(part));
}

function normalizeDob(value) {
  if (!value) return null;
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const dmy = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  return dmy ? `${dmy[3]}-${dmy[2]}-${dmy[1]}` : null;
}

function dobMatches(user, holderDob) {
  if (!user.dateOfBirth || !holderDob) return null;
  return new Date(user.dateOfBirth).toISOString().slice(0, 10) === holderDob;
}

function present(record) {
  const doc = record.toObject ? record.toObject() : record;
  return {
    id: String(doc._id),
    type: doc.type,
    label: ID_TYPES[doc.type]?.label,
    status: doc.status,
    maskedId: doc.maskedId,
    holder: doc.status === 'verified' ? { fullName: doc.holder?.fullName, dateOfBirth: doc.holder?.dateOfBirth, gender: doc.holder?.gender } : undefined,
    match: doc.match,
    message: doc.reason ? REASONS[doc.reason] : undefined,
    verifiedAt: doc.verifiedAt,
    createdAt: doc.createdAt,
  };
}

/** Turns a VerifyNG failure into something safe to show; returns null when the lookup itself was rejected. */
function toApiError(err) {
  if (!(err instanceof VerifyngError)) return err;

  if (INFRA_CODES.has(err.code)) {
    console.error('[verifyng] integration problem:', err.code, err.message);
    return new ApiError(503, 'Identity verification is temporarily unavailable. Please try again later.');
  }
  if (err.code === 'TOO_MANY_ATTEMPTS') return new ApiError(429, 'Too many requests. Please wait a minute and try again.');
  if (err.code === 'CONNECTION_ERROR' || err.code === 'INVALID_RESPONSE' || err.status >= 500) {
    console.log('[verifyng] service problem:', err.code, err.message);
    return new ApiError(502, 'The ID database couldn’t be reached right now. You haven’t been charged. Please try again shortly.');
  }
  return null;
}

function evaluate(user, config, data) {
  const check = data?.checks?.[config.checkKey];

  if (!check || check.status === 'unavailable') {
    throw new ApiError(502, 'The ID database is unavailable right now. You haven’t been charged. Please try again shortly.');
  }

  const outcome = data.outcome;
  const base = { holder: undefined, match: undefined };

  if (outcome === 'manual_review' || outcome === 'inconclusive') return { ...base, status: 'review', reason: 'IN_REVIEW', check };
  if (outcome !== 'approved' || check.status !== 'passed') return { ...base, status: 'failed', reason: 'NOT_FOUND', check };

  const holder = {
    firstName: check.first_name,
    lastName: check.last_name,
    middleName: check.middle_name,
    fullName: check.matched_name || [check.first_name, check.middle_name, check.last_name].filter(Boolean).join(' '),
    dateOfBirth: normalizeDob(check.date_of_birth),
    gender: check.gender,
  };
  const match = { name: namesMatch(user, holder), dateOfBirth: dobMatches(user, holder.dateOfBirth) };

  if (!match.name) return { status: 'mismatch', reason: 'NAME_MISMATCH', holder, match, check };
  if (match.dateOfBirth === false) return { status: 'mismatch', reason: 'DOB_MISMATCH', holder, match, check };
  return { status: 'verified', holder, match, check };
}

/* ---------- handlers ---------- */

// GET /identity
export const getIdentityStatus = asyncHandler(async (req, res) => {
  const records = await IdentityVerification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);

  const items = {};
  for (const type of Object.keys(ID_TYPES)) {
    const ofType = records.filter((record) => record.type === type);
    const best = ofType.find((record) => record.status === 'verified') || ofType[0];
    items[type] = best ? present(best) : null;
  }
  sendSuccess(res, { items });
});

// POST /identity/verify  { type, number }
export const verifyId = asyncHandler(async (req, res) => {
  const type = String(req.body?.type || '');
  const config = ID_TYPES[type];
  if (!config) throw new ApiError(400, 'Choose a valid ID type');

  const number = String(req.body?.number || '').replace(/[\s-]/g, '').toUpperCase();
  if (!config.pattern.test(number)) throw new ApiError(400, config.hint);

  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'Account not found');

  if (await IdentityVerification.exists({ user: user._id, type, status: 'verified' })) {
    throw new ApiError(409, `Your ${config.label} is already verified`);
  }

  const idHash = hashId(type, number);
  if (await IdentityVerification.exists({ type, idHash, status: 'verified', user: { $ne: user._id } })) {
    throw new ApiError(409, `This ${config.label} is already linked to another account. Contact support if you think this is a mistake.`);
  }

  const recentAttempts = await IdentityVerification.countDocuments({
    user: user._id,
    type,
    createdAt: { $gte: new Date(Date.now() - DAY_MS) },
  });
  if (recentAttempts >= DAILY_ATTEMPTS) {
    throw new ApiError(429, `You’ve reached today’s limit for ${config.label} checks. Please try again tomorrow.`);
  }

  // Look the ID up. The number is only passed through to VerifyNG, never logged or stored.
  let data = null;
  let rejected = false;
  try {
    data = await verifyIdentity({
      checkKey: config.checkKey,
      fields: { [config.field]: number, first_name: user.firstName, last_name: user.lastName },
      reference: String(user._id),
    });
  } catch (err) {
    const mapped = toApiError(err);
    if (mapped) throw mapped;
    console.error('[verifyng] lookup rejected:', err.code, err.status); // 4xx: treat as "couldn't verify"
    rejected = true;
  }

  const result = rejected ? { status: 'failed', reason: 'NOT_FOUND', check: {} } : evaluate(user, config, data);

  let record;
  try {
    record = await IdentityVerification.create({
      user: user._id,
      type,
      status: result.status,
      reason: result.reason,
      idHash,
      maskedId: maskId(number),
      holder: result.holder,
      match: result.match,
      provider: {
        name: result.check.provider,
        sessionId: data?.session_id,
        reference: data?.reference,
        outcome: data?.outcome,
        source: result.check.source,
        confidence: result.check.confidence ?? data?.overall_confidence,
        cost: result.check.cost,
      },
      verifiedAt: result.status === 'verified' ? new Date() : undefined,
    });
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, `This ${config.label} is already verified on an account`);
    throw err;
  }

  sendSuccess(
    res,
    { verification: present(record) },
    result.status === 'verified' ? `Your ${config.label} has been verified` : 'Verification completed',
  );
});