import IdentityVerification from '../models/IdentityVerification.js';
import Liveness from '../models/Liveness.js';
import LoanApplication from '../models/LoanApplication.js';
import { getCardEligibility } from './studentCard.service.js';

const CGPA_LEVELS = new Set(['200', '300', '400', '500', '600']); // second year upward
const COUNTS_FOR_PERIOD = ['submitted', 'approved', 'disbursed', 'repaid'];
const UNSETTLED = ['submitted', 'approved', 'disbursed'];

export const PERIOD_LABELS = { semester: 'semester', yearly: 'year', session: 'academic session' };

/** Sessions start in September: Sep–Jan is semester 1, Feb–Aug is semester 2. */
export function academicPeriodKey(accessPeriod, date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const start = month >= 8 ? year : year - 1;
  if (accessPeriod === 'yearly') return String(year);
  if (accessPeriod === 'semester') return `${start}/${start + 1}-${month >= 8 || month === 0 ? 'S1' : 'S2'}`;
  return `${start}/${start + 1}`;
}

const nameTokens = (value = '') =>
  String(value)
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^A-Z]+/)
    .filter(Boolean)
    .sort()
    .join(' ');
export const sameName = (a, b) => nameTokens(a) === nameTokens(b);

/** What must already be in place on the student's account before they can start an application. */
export async function getAccountRequirements(user) {
  const [nin, liveness, card] = await Promise.all([
    IdentityVerification.exists({ user: user._id, type: 'nin', status: 'verified' }),
    Liveness.exists({ user: user._id, status: 'passed' }),
    getCardEligibility(user._id),
  ]);

  const items = {
    profile: {
      ok: Boolean(user.institution && user.matricNumber && user.level),
      label: 'Complete your profile (institution, matric number and level)',
      tab: 'profile',
    },
    nin: { ok: Boolean(nin), label: 'Verify your NIN', tab: 'identity' },
    liveness: { ok: Boolean(liveness), label: 'Complete face verification', tab: 'liveness' },
    studentCard: { ok: card.eligible, label: 'Get an active student ID card', tab: 'id-card', message: card.message },
  };

  return {
    items,
    allMet: Object.values(items).every((item) => item.ok),
    requiresCgpa: CGPA_LEVELS.has(user.level),
  };
}

/** Period rule (one per semester / year / session) and the "previous loan must be settled" rule. */
export async function checkCanApply(userId, loan, periodKey = academicPeriodKey(loan.accessPeriod)) {
  const taken = await LoanApplication.exists({
    user: userId,
    loan: loan._id,
    periodKey,
    status: { $in: COUNTS_FOR_PERIOD },
  });
  if (taken) {
    return { ok: false, code: 'PERIOD_TAKEN', message: `You’ve already applied for this loan this ${PERIOD_LABELS[loan.accessPeriod]}.` };
  }

  if (loan.requirePreviousRepaid) {
    const unsettled = await LoanApplication.exists({ user: userId, status: { $in: UNSETTLED } });
    if (unsettled) {
      return {
        ok: false,
        code: 'PREVIOUS_LOAN_OPEN',
        message: 'You have a loan application or loan that isn’t settled yet. Finish repaying it before applying for another.',
      };
    }
  }
  return { ok: true };
}

/** Lists what is still missing in each section of a draft application. */
export function checklist(app) {
  const docs = app.documents || {};
  const payout = app.payoutAccount || {};

  const details = [];
  if (!app.institutionType) details.push('Choose your type of institution');
  if (!(app.amount > 0)) details.push('Choose the loan amount');
  if (!payout.bankName || !/^\d{10}$/.test(payout.accountNumber || '') || !(payout.accountName || '').trim()) {
    details.push('Add the bank account the loan should be paid into');
  }

  const documents = [];
  if (!docs.schoolId?.url) documents.push('Upload your school ID card');
  if (!docs.jambResult?.url) documents.push('Upload your JAMB result');
  if (!docs.admissionLetter?.url) documents.push('Upload your admission letter');
  if (app.requiresCgpa && !docs.cgpaResult?.url) documents.push('Upload your latest CGPA result');

  const guarantors = [];
  (app.guarantors || []).forEach((g, index) => {
    if (!(g?.fullName && g.phone && g.relationship && g.address && g.idType && g.idCard?.url)) {
      guarantors.push(`Complete the details and ID card for guarantor ${index + 1}`);
    }
  });

  const agreement = [];
  if (!app.agreement?.signature?.url || !app.agreement?.signedName) agreement.push('Sign the loan agreement');

  return { details, documents, guarantors, agreement };
}

export const missingItems = (app) => Object.values(checklist(app)).flat();