import mongoose from 'mongoose';
import IdentityVerification from '../models/IdentityVerification.js';
import Liveness from '../models/Liveness.js';
import Loan from '../models/Loan.js';
import LoanApplication from '../models/LoanApplication.js';
import LoanRefund from '../models/LoanRefund.js';
import StudentCard from '../models/StudentCard.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { getSignedLivenessUrl } from '../utils/livenessImage.js'; // your existing helper, adjust the path
import { INSTITUTION_TYPES, getInstitutionType, isInstitutionType } from '../data/nigerianInstitutionFees.js';
import { presentApplication, presentRefund } from '../services/loanPresenter.js';
import { searchSchoolRecords } from '../services/schoolRecords.service.js';
import { addMonths, cleanText, escapeRegex, round2 } from '../utils/loanHelpers.js';

const presentLoan = (loan) => {
  const doc = loan.toObject();
  return {
    ...doc,
    id: String(doc._id),
    institutionTypes: doc.institutionTypes,
    institutionTypeNames: doc.institutionTypes.map((id) => getInstitutionType(id)?.name || id),
  };
};

function parseLoan(body = {}) {
  const name = cleanText(body.name, 80);
  const institutionTypes = [...new Set(Array.isArray(body.institutionTypes) ? body.institutionTypes : [])];
  const minAmount = Math.round(Number(body.minAmount));
  const maxAmount = Math.round(Number(body.maxAmount));
  const interestPercent = Number(body.interestPercent ?? 0);
  const repaymentMonths = Math.round(Number(body.repaymentMonths));
  const applicationFee = Math.round(Number(body.applicationFee ?? 10000));
  const account = body.repaymentAccount || {};
  const repaymentAccount = {
    bankName: cleanText(account.bankName, 60),
    accountNumber: cleanText(account.accountNumber, 10),
    accountName: cleanText(account.accountName, 80),
  };

  if (name.length < 3) throw new ApiError(400, 'Give the loan a name');
  if (institutionTypes.length === 0 || !institutionTypes.every(isInstitutionType)) throw new ApiError(400, 'Choose at least one institution type from the list');
  if (!(minAmount >= 1000) || !(maxAmount >= minAmount)) throw new ApiError(400, 'Enter a valid minimum and maximum amount');
  if (!(interestPercent >= 0 && interestPercent <= 100)) throw new ApiError(400, 'Interest must be between 0 and 100%');
  if (!['semester', 'yearly', 'session'].includes(body.accessPeriod)) throw new ApiError(400, 'Choose semester, yearly or session');
  if (!(repaymentMonths >= 1 && repaymentMonths <= 60)) throw new ApiError(400, 'Repayment period must be 1 to 60 months');
  if (!(applicationFee >= 0)) throw new ApiError(400, 'Enter a valid application fee');
  if (!repaymentAccount.bankName || !/^\d{10}$/.test(repaymentAccount.accountNumber) || repaymentAccount.accountName.length < 3) {
    throw new ApiError(400, 'Enter the bank name, a 10-digit account number and the account name for repayments');
  }

  return {
    name,
    description: cleanText(body.description, 500),
    institutionTypes,
    minAmount,
    maxAmount,
    interestPercent,
    accessPeriod: body.accessPeriod,
    requirePreviousRepaid: body.requirePreviousRepaid === undefined ? true : Boolean(body.requirePreviousRepaid),
    repaymentMonths,
    applicationFee,
    repaymentAccount,
    status: body.status === 'paused' ? 'paused' : 'active',
  };
}

async function findApplication(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Application not found');
  const app = await LoanApplication.findById(id).populate('loan');
  if (!app) throw new ApiError(404, 'Application not found');
  return app;
}

/* ---------- loan products ---------- */

export const listInstitutionTypes = asyncHandler(async (_req, res) => {
  sendSuccess(res, { types: INSTITUTION_TYPES });
});

export const listProducts = asyncHandler(async (_req, res) => {
  const loans = await Loan.find().sort({ createdAt: -1 });
  sendSuccess(res, { products: loans.map(presentLoan) });
});

export const createProduct = asyncHandler(async (req, res) => {
  const loan = await Loan.create({ ...parseLoan(req.body), createdBy: req.user._id });
  sendSuccess(res, { product: presentLoan(loan) }, 'Loan created');
});

export const updateProduct = asyncHandler(async (req, res) => {
  const loan = await Loan.findByIdAndUpdate(req.params.id, parseLoan(req.body), { new: true, runValidators: true });
  if (!loan) throw new ApiError(404, 'Loan not found');
  sendSuccess(res, { product: presentLoan(loan) }, 'Loan updated');
});

/* ---------- applications ---------- */

export const listApplications = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = 20;
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const q = cleanText(req.query.q, 80);
  if (q) {
    const terms = q.split(/\s+/).filter(Boolean).slice(0, 4);
    const users = await User.find({
      $and: terms.map((term) => {
        const rx = new RegExp(escapeRegex(term), 'i');
        return { $or: [{ firstName: rx }, { lastName: rx }, { email: rx }, { matricNumber: rx }] };
      }),
    })
      .select('_id')
      .limit(200);
    filter.user = { $in: users.map((entry) => entry._id) };
  }

  const [apps, total] = await Promise.all([
    LoanApplication.find(filter)
      .sort({ submittedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'firstName lastName institution matricNumber'),
    LoanApplication.countDocuments(filter),
  ]);

  sendSuccess(res, {
    applications: apps.map((app) => ({
      id: String(app._id),
      status: app.status,
      studentName: `${app.user?.firstName ?? ''} ${app.user?.lastName ?? ''}`.trim(),
      institution: app.user?.institution,
      matricNumber: app.user?.matricNumber,
      loanName: app.loanSnapshot?.name,
      amount: app.amount,
      totalRepayable: app.totalRepayable,
      outstanding: Math.max(round2(app.totalRepayable - app.amountRepaid), 0),
      isOverdue: app.status === 'disbursed' && Boolean(app.dueDate) && app.dueDate < new Date(),
      schoolCheck: app.review?.schoolCheck?.status || 'pending',
      submittedAt: app.submittedAt,
      createdAt: app.createdAt,
    })),
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
    total,
  });
});

export const getApplication = asyncHandler(async (req, res) => {
  const app = await findApplication(req.params.id);
  const [user, nin, liveness, card, refunds] = await Promise.all([
    User.findById(app.user),
    IdentityVerification.findOne({ user: app.user, type: 'nin', status: 'verified' }),
    Liveness.findOne({ user: app.user, status: 'passed' }).sort({ completedAt: -1 }),
    StudentCard.findOne({ user: app.user }),
    LoanRefund.find({ application: app._id }).sort({ createdAt: -1 }),
  ]);

  sendSuccess(res, {
    application: presentApplication(app, { admin: true, refunds }),
    student: user && {
      id: String(user._id),
      fullName: `${user.firstName} ${user.lastName}`,
      email: user.email,
      phone: user.phone,
      institution: user.institution,
      department: user.department,
      matricNumber: user.matricNumber,
      level: user.level,
      graduationYear: user.graduationYear,
      dateOfBirth: user.dateOfBirth,
      photoUrl: user.profilePhoto?.url,
    },
    nin: nin && {
      maskedId: nin.maskedId,
      fullName: nin.holder?.fullName,
      dateOfBirth: nin.holder?.dateOfBirth,
      verifiedAt: nin.verifiedAt,
      nameMatch: nin.match?.name,
      dobMatch: nin.match?.dateOfBirth,
    },
    liveness: liveness && {
      similarity: liveness.similarity,
      completedAt: liveness.completedAt,
      imageUrl: liveness.image?.publicId ? getSignedLivenessUrl(liveness.image.publicId) : null,
    },
    studentCard: card && {
      cardNumber: card.cardNumber,
      status: card.status,
      issuedAt: card.issuedAt,
      expiresAt: card.expiresAt,
    },
  });
});

// PATCH /admin/loans/applications/:id/review  { docChecks: [{key, verified, note}], schoolCheck: {status, source, note} }
export const saveReview = asyncHandler(async (req, res) => {
  const app = await findApplication(req.params.id);
  if (!['submitted', 'approved'].includes(app.status)) throw new ApiError(409, 'This application can’t be reviewed in its current state');

  const KEYS = new Set(['schoolId', 'jambResult', 'admissionLetter', 'cgpaResult', 'guarantor1', 'guarantor2', 'agreement']);
  const { docChecks, schoolCheck } = req.body || {};

  if (Array.isArray(docChecks)) {
    app.review.docChecks = docChecks
      .filter((check) => KEYS.has(check.key))
      .map((check) => ({ key: check.key, verified: Boolean(check.verified), note: cleanText(check.note, 300) }));
  }
  if (schoolCheck) {
    if (!['pending', 'confirmed', 'not_found'].includes(schoolCheck.status)) throw new ApiError(400, 'Invalid school check status');
    app.review.schoolCheck = {
      status: schoolCheck.status,
      source: cleanText(schoolCheck.source, 80),
      note: cleanText(schoolCheck.note, 400),
      checkedBy: req.user._id,
      checkedAt: new Date(),
    };
  }
  app.review.reviewedBy = req.user._id;
  await app.save();

  sendSuccess(res, { application: presentApplication(app, { admin: true }) }, 'Review saved');
});

export const approveApplication = asyncHandler(async (req, res) => {
  const app = await findApplication(req.params.id);
  if (app.status !== 'submitted') throw new ApiError(409, 'Only submitted applications can be approved');
  if (app.review?.schoolCheck?.status !== 'confirmed') {
    throw new ApiError(400, 'Confirm that the student attends the school they claim (and save the review) before approving');
  }
  app.status = 'approved';
  app.review.reviewedBy = req.user._id;
  app.review.reviewedAt = new Date();
  await app.save();
  sendSuccess(res, { application: presentApplication(app, { admin: true }) }, 'Application approved');
});

export const rejectApplication = asyncHandler(async (req, res) => {
  const app = await findApplication(req.params.id);
  if (!['submitted', 'approved'].includes(app.status)) throw new ApiError(409, 'This application can’t be rejected now');
  const reason = cleanText(req.body?.reason, 400);
  if (reason.length < 5) throw new ApiError(400, 'Give the student a reason for the rejection');

  app.status = 'rejected';
  app.review.rejectionReason = reason;
  app.review.reviewedBy = req.user._id;
  app.review.reviewedAt = new Date();
  await app.save();
  sendSuccess(res, { application: presentApplication(app, { admin: true }) }, 'Application rejected');
});

// POST /admin/loans/applications/:id/disburse  { reference, note }
// Records a payout you have already made. This system does not move money itself.
export const disburseApplication = asyncHandler(async (req, res) => {
  const app = await findApplication(req.params.id);
  if (app.status !== 'approved') throw new ApiError(409, 'Only approved applications can be disbursed');
  const reference = cleanText(req.body?.reference, 80);
  if (reference.length < 3) throw new ApiError(400, 'Enter the transfer reference for the payout');

  const now = new Date();
  app.status = 'disbursed';
  app.disbursement = { reference, note: cleanText(req.body?.note, 300), disbursedAt: now, recordedBy: req.user._id };
  app.dueDate = addMonths(now, app.loanSnapshot.repaymentMonths);
  await app.save();
  sendSuccess(res, { application: presentApplication(app, { admin: true }) }, 'Disbursement recorded');
});

export const searchSchools = asyncHandler(async (req, res) => {
  sendSuccess(res, await searchSchoolRecords({ name: cleanText(req.query.name, 100), institution: cleanText(req.query.institution, 120) }));
});

/* ---------- refunds ---------- */

export const listRefunds = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const refunds = await LoanRefund.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('user', 'firstName lastName email')
    .populate('application', 'loanSnapshot amount totalRepayable amountRepaid');

  sendSuccess(res, {
    refunds: refunds.map((refund) => ({
      ...presentRefund(refund),
      applicationId: String(refund.application?._id),
      studentName: `${refund.user?.firstName ?? ''} ${refund.user?.lastName ?? ''}`.trim(),
      loanName: refund.application?.loanSnapshot?.name,
      totalRepayable: refund.application?.totalRepayable,
      amountRepaid: refund.application?.amountRepaid,
    })),
  });
});

export const approveRefund = asyncHandler(async (req, res) => {
  const refund = await LoanRefund.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    { $set: { status: 'approved', reviewedBy: req.user._id, reviewedAt: new Date() } },
    { new: true },
  );
  if (!refund) throw new ApiError(409, 'This payment was already reviewed or doesn’t exist');

  const app = await LoanApplication.findByIdAndUpdate(refund.application, { $inc: { amountRepaid: refund.amount } }, { new: true });
  if (app.status === 'disbursed' && round2(app.amountRepaid) >= round2(app.totalRepayable)) {
    app.status = 'repaid';
    app.repaidAt = new Date();
    await app.save();
  }
  sendSuccess(res, { refund: presentRefund(refund), loanStatus: app.status }, 'Payment approved');
});

export const rejectRefund = asyncHandler(async (req, res) => {
  const reason = cleanText(req.body?.reason, 300);
  if (reason.length < 5) throw new ApiError(400, 'Tell the student why the payment was rejected');
  const refund = await LoanRefund.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    { $set: { status: 'rejected', rejectionReason: reason, reviewedBy: req.user._id, reviewedAt: new Date() } },
    { new: true },
  );
  if (!refund) throw new ApiError(409, 'This payment was already reviewed or doesn’t exist');
  sendSuccess(res, { refund: presentRefund(refund) }, 'Payment rejected');
});