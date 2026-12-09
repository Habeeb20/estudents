import crypto from 'crypto';
import mongoose from 'mongoose';
import Loan from '../models/Loan.js';
import LoanApplication from '../models/LoanApplication.js';
import LoanRefund from '../models/LoanRefund.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { AGREEMENT_VERSION, buildAgreement } from '../data/loanAgreement.js';
import { getInstitutionType } from '../data/nigerianInstitutionFees.js';
import { removeFiles, storeFile } from '../services/cloudinaryUpload.service.js';
import { finalizeApplicationFee } from '../services/loanFee.service.js';
import {
  academicPeriodKey,
  checkCanApply,
  getAccountRequirements,
  missingItems,
  sameName,
} from '../services/loanEligibility.service.js';
import { presentApplication, presentRefund } from '../services/loanPresenter.js';
import { initializeTransaction } from '../services/paystack.service.js';
import { PHONE_RE, cleanText, naira, normPhone, round2 } from '../utils/loanHelpers.js';

const DOC_KINDS = ['schoolId', 'jambResult', 'admissionLetter', 'cgpaResult'];
const ID_TYPES = ['nin', 'voters_card', 'drivers_license', 'passport', 'other'];

const priceLoan = (amount, interestPercent) => {
  const interestAmount = round2((amount * (interestPercent || 0)) / 100);
  return { interestAmount, totalRepayable: round2(amount + interestAmount) };
};

async function loadApplication(req, { draft = false } = {}) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Application not found');
  const app = await LoanApplication.findOne({ _id: req.params.id, user: req.user._id }).populate('loan');
  if (!app) throw new ApiError(404, 'Application not found');
  if (draft && app.status !== 'draft') throw new ApiError(409, 'This application has been submitted and can’t be edited any more');
  return app;
}

async function respond(res, app, user, message, refunds) {
  if (!app.populated('loan')) await app.populate('loan');
  const agreementTemplate =
    app.status === 'draft'
      ? {
          version: AGREEMENT_VERSION,
          text: buildAgreement({
            studentName: `${user.firstName} ${user.lastName}`,
            loanName: app.loanSnapshot.name,
            amount: app.amount,
            interestAmount: app.interestAmount,
            totalRepayable: app.totalRepayable,
            repaymentMonths: app.loanSnapshot.repaymentMonths,
          }),
        }
      : undefined;
  sendSuccess(res, { application: presentApplication(app, { agreementTemplate, refunds }) }, message);
}

const folderFor = (app, name) => `student-platform/loans/${app._id}/${name}`;

/* ------------------------------------------------------------------ */

// GET /loans
export const listLoans = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const [loans, requirements, drafts] = await Promise.all([
    Loan.find({ status: 'active' }).sort({ createdAt: -1 }),
    getAccountRequirements(user),
    LoanApplication.find({ user: user._id, status: 'draft' }).select('loan periodKey'),
  ]);

  const items = await Promise.all(
    loans.map(async (loan) => {
      const key = academicPeriodKey(loan.accessPeriod);
      const draft = drafts.find((entry) => String(entry.loan) === String(loan._id) && entry.periodKey === key);
      const check = draft ? { ok: true } : await checkCanApply(user._id, loan, key);
      return {
        id: String(loan._id),
        name: loan.name,
        description: loan.description,
        institutionTypes: loan.institutionTypes.map((id) => ({ id, name: getInstitutionType(id)?.name || id })),
        minAmount: loan.minAmount,
        maxAmount: loan.maxAmount,
        interestPercent: loan.interestPercent,
        accessPeriod: loan.accessPeriod,
        repaymentMonths: loan.repaymentMonths,
        applicationFee: loan.applicationFee,
        requirePreviousRepaid: loan.requirePreviousRepaid,
        draftId: draft ? String(draft._id) : null,
        canApply: check.ok,
        blockedReason: check.message,
      };
    }),
  );

  sendSuccess(res, { loans: items, requirements });
});

// POST /loans/:loanId/applications
export const startApplication = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.loanId)) throw new ApiError(404, 'Loan not found');
  const loan = await Loan.findOne({ _id: req.params.loanId, status: 'active' });
  if (!loan) throw new ApiError(404, 'This loan isn’t available');

  const user = await User.findById(req.user._id);
  const requirements = await getAccountRequirements(user);
  if (!requirements.allMet) {
    return res.status(403).json({
      success: false,
      code: 'REQUIREMENTS_NOT_MET',
      message: 'Complete the requirements on your account before applying for a loan.',
      requirements,
    });
  }

  const periodKey = academicPeriodKey(loan.accessPeriod);
  const existing = await LoanApplication.findOne({ user: user._id, loan: loan._id, periodKey, status: 'draft' }).populate('loan');
  if (existing) return respond(res, existing, user, 'Continuing your application');

  const check = await checkCanApply(user._id, loan, periodKey);
  if (!check.ok) throw new ApiError(409, check.message);

  let app;
  try {
    app = await LoanApplication.create({
      user: user._id,
      loan: loan._id,
      periodKey,
      loanSnapshot: {
        name: loan.name,
        interestPercent: loan.interestPercent,
        repaymentMonths: loan.repaymentMonths,
        accessPeriod: loan.accessPeriod,
        repaymentAccount: loan.repaymentAccount,
      },
      amount: loan.minAmount,
      ...priceLoan(loan.minAmount, loan.interestPercent),
      levelAtApply: user.level,
      requiresCgpa: requirements.requiresCgpa,
      fee: { amount: loan.applicationFee },
    });
  } catch (err) {
    if (err.code !== 11000) throw err;
    app = await LoanApplication.findOne({ user: user._id, loan: loan._id, periodKey, status: 'draft' });
  }
  respond(res, app, user, 'Application started');
});

// GET /loans/applications
export const listMyApplications = asyncHandler(async (req, res) => {
  const apps = await LoanApplication.find({ user: req.user._id, status: { $ne: 'cancelled' } }).sort({ createdAt: -1 });
  sendSuccess(res, { applications: apps.map((app) => presentApplication(app)) });
});

// GET /loans/applications/:id
export const getMyApplication = asyncHandler(async (req, res) => {
  const app = await loadApplication(req);
  const refunds = await LoanRefund.find({ application: app._id }).sort({ createdAt: -1 });
  await respond(res, app, req.user, 'OK', refunds);
});

// PATCH /loans/applications/:id  { institutionType, amount, payoutAccount }
export const updateApplication = asyncHandler(async (req, res) => {
  const app = await loadApplication(req, { draft: true });
  const { institutionType, amount, payoutAccount } = req.body || {};
  const loan = app.loan;

  if (institutionType !== undefined) {
    if (!loan.institutionTypes.includes(institutionType)) {
      throw new ApiError(400, 'This loan isn’t available for that type of institution');
    }
    app.institutionType = institutionType;
  }

  let amountChanged = false;
  if (amount !== undefined) {
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value < loan.minAmount || value > loan.maxAmount) {
      throw new ApiError(400, `The amount must be between ${naira(loan.minAmount)} and ${naira(loan.maxAmount)}`);
    }
    if (value !== app.amount) {
      amountChanged = true;
      app.amount = value;
      app.set(priceLoan(value, app.loanSnapshot.interestPercent));
    }
  }

  if (payoutAccount !== undefined) {
    const account = {
      bankName: cleanText(payoutAccount.bankName, 60),
      accountNumber: cleanText(payoutAccount.accountNumber, 10),
      accountName: cleanText(payoutAccount.accountName, 80),
    };
    if (!account.bankName || !/^\d{10}$/.test(account.accountNumber) || account.accountName.length < 3) {
      throw new ApiError(400, 'Enter the bank name, a 10-digit account number and the account name');
    }
    app.payoutAccount = account;
  }

  // The agreement states the amount, so changing the amount means signing again.
  if (amountChanged && app.agreement?.signature?.url) {
    removeFiles([app.agreement.signature]);
    app.set('agreement', undefined);
  }

  await app.save();
  await respond(res, app, req.user, amountChanged ? 'Saved. Please sign the agreement again because the amount changed.' : 'Loan details saved');
});

// DELETE /loans/applications/:id  (cancels a draft)
export const cancelApplication = asyncHandler(async (req, res) => {
  const app = await loadApplication(req, { draft: true });
  removeFiles([
    app.documents?.schoolId,
    app.documents?.jambResult,
    app.documents?.admissionLetter,
    app.documents?.cgpaResult,
    app.agreement?.signature,
    ...app.guarantors.map((g) => g.idCard),
  ]);
  app.status = 'cancelled';
  await app.save();
  sendSuccess(res, {}, 'Application cancelled');
});

// PUT /loans/applications/:id/documents/:kind   (multipart, field "file")
export const uploadDocument = asyncHandler(async (req, res) => {
  const app = await loadApplication(req, { draft: true });
  const { kind } = req.params;
  if (!DOC_KINDS.includes(kind)) throw new ApiError(404, 'Unknown document');
  if (kind === 'cgpaResult' && !app.requiresCgpa) throw new ApiError(400, 'A CGPA result isn’t required for your level');

  const previous = app.documents?.[kind];
  app.set(`documents.${kind}`, await storeFile(req.file, folderFor(app, kind)));
  await app.save();
  if (previous?.publicId) removeFiles([previous]);

  await respond(res, app, req.user, 'Document uploaded');
});

// PUT /loans/applications/:id/guarantors/:index   (multipart, optional field "idCard")
export const saveGuarantor = asyncHandler(async (req, res) => {
  const app = await loadApplication(req, { draft: true });
  const index = Number(req.params.index);
  if (![0, 1].includes(index)) throw new ApiError(404, 'Guarantor not found');

  const body = req.body || {};
  const data = {
    fullName: cleanText(body.fullName, 80),
    phone: cleanText(body.phone, 20).replace(/[\s-]/g, ''),
    email: cleanText(body.email, 120).toLowerCase(),
    relationship: cleanText(body.relationship, 40),
    address: cleanText(body.address, 200),
    occupation: cleanText(body.occupation, 80),
    idType: body.idType,
  };

  if (data.fullName.length < 3) throw new ApiError(400, 'Enter the guarantor’s full name');
  if (!PHONE_RE.test(data.phone)) throw new ApiError(400, 'Enter a valid Nigerian phone number for the guarantor');
  if (!data.relationship) throw new ApiError(400, 'Say how the guarantor knows you');
  if (data.address.length < 6) throw new ApiError(400, 'Enter the guarantor’s address');
  if (!ID_TYPES.includes(data.idType)) throw new ApiError(400, 'Choose the type of ID you are uploading');
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) throw new ApiError(400, 'Enter a valid guarantor email or leave it blank');

  const other = app.guarantors[1 - index];
  if (other?.phone && normPhone(other.phone) === normPhone(data.phone)) {
    throw new ApiError(400, 'Your two guarantors need different phone numbers');
  }
  if (req.user.phone && normPhone(req.user.phone) === normPhone(data.phone)) {
    throw new ApiError(400, 'You can’t be your own guarantor');
  }

  const guarantor = app.guarantors[index];
  if (!req.file && !guarantor.idCard?.url) throw new ApiError(400, 'Upload the guarantor’s ID card');

  const previous = guarantor.idCard;
  guarantor.set(data);
  if (req.file) guarantor.idCard = await storeFile(req.file, folderFor(app, `guarantor-${index + 1}`));
  app.markModified('guarantors');
  await app.save();
  if (req.file && previous?.publicId) removeFiles([previous]);

  await respond(res, app, req.user, `Guarantor ${index + 1} saved`);
});

// PUT /loans/applications/:id/agreement   (multipart: field "signature" + signedName + accepted)
export const signAgreement = asyncHandler(async (req, res) => {
  const app = await loadApplication(req, { draft: true });
  const user = await User.findById(req.user._id);

  if (!app.institutionType || !app.payoutAccount?.accountNumber) {
    throw new ApiError(400, 'Fill in your loan details before signing the agreement');
  }
  if (String(req.body?.accepted) !== 'true') throw new ApiError(400, 'Tick the box to confirm you have read and accept the agreement');

  const signedName = cleanText(req.body?.signedName, 80);
  if (!sameName(signedName, `${user.firstName} ${user.lastName}`)) {
    throw new ApiError(400, `Type your full name exactly as it appears on your account: ${user.firstName} ${user.lastName}`);
  }

  const previous = app.agreement?.signature;
  app.agreement = {
    version: AGREEMENT_VERSION,
    signedName,
    signature: await storeFile(req.file, folderFor(app, 'signature')),
    signedAt: new Date(),
    ip: req.ip,
  };
  await app.save();
  if (previous?.publicId) removeFiles([previous]);

  await respond(res, app, user, 'Agreement signed');
});

// POST /loans/applications/:id/pay   → starts the ₦ application fee payment
export const startPayment = asyncHandler(async (req, res) => {
  const app = await loadApplication(req, { draft: true });
  const user = await User.findById(req.user._id);

  if (app.loan.status !== 'active') throw new ApiError(409, 'This loan is no longer open for applications');

  const requirements = await getAccountRequirements(user);
  if (!requirements.allMet) {
    return res.status(403).json({ success: false, code: 'REQUIREMENTS_NOT_MET', message: 'Your account no longer meets the loan requirements.', requirements });
  }
  const check = await checkCanApply(user._id, app.loan, app.periodKey);
  if (!check.ok) throw new ApiError(409, check.message);

  const missing = missingItems(app);
  if (missing.length) {
    return res.status(400).json({ success: false, message: 'Complete every section before paying the application fee.', missing });
  }

  const reference = `LOANFEE-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  let transaction;
  try {
    transaction = await initializeTransaction({
      email: user.email,
      amountKobo: Math.round(app.fee.amount * 100),
      reference,
      metadata: { purpose: 'loan_application_fee', applicationId: String(app._id), userId: String(user._id) },
    });
  } catch (err) {
    console.error('[loan-fee] paystack init failed:', err.message);
    throw new ApiError(502, 'Could not start payment. Please try again.');
  }

  app.fee.references.push(reference);
  app.fee.accessCode = transaction.access_code;
  await app.save();

  sendSuccess(res, { reference, accessCode: transaction.access_code, amount: app.fee.amount });
});

// POST /loans/applications/:id/pay/verify   { reference }
export const verifyPayment = asyncHandler(async (req, res) => {
  const reference = String(req.body?.reference || '').trim();
  const app = await finalizeApplicationFee(reference, req.user._id);
  if (String(app._id) !== req.params.id) throw new ApiError(404, 'Payment reference not found');

  await respond(res, app, req.user, app.fee.status === 'paid' ? 'Payment confirmed. Your application has been submitted.' : 'Payment is still being confirmed');
});

// POST /loans/applications/:id/refunds   (multipart: field "receipt" + form fields)
export const submitRefund = asyncHandler(async (req, res) => {
  const app = await loadApplication(req);
  if (app.status !== 'disbursed') throw new ApiError(409, 'Repayments can only be recorded on an active loan');

  const pending = await LoanRefund.aggregate([
    { $match: { application: app._id, status: 'pending' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const outstanding = round2(app.totalRepayable - app.amountRepaid - (pending[0]?.total || 0));

  const amount = round2(req.body?.amount);
  if (!(amount > 0) || amount > outstanding) {
    throw new ApiError(
      400,
      outstanding > 0 ? `Enter an amount up to ${naira(outstanding)}` : 'Every naira still owed already has a payment waiting for approval',
    );
  }

  const paidAt = new Date(req.body?.paidAt);
  if (Number.isNaN(paidAt.getTime()) || paidAt > new Date()) throw new ApiError(400, 'Enter the date you made the payment');

  const bankName = cleanText(req.body?.bankName, 60);
  const reference = cleanText(req.body?.reference, 80);
  if (!bankName || !reference) throw new ApiError(400, 'Enter the bank you paid from and the transaction reference');

  const receipt = await storeFile(req.file, folderFor(app, 'receipts'));
  await LoanRefund.create({
    application: app._id,
    user: req.user._id,
    amount,
    paidAt,
    bankName,
    reference,
    note: cleanText(req.body?.note, 300),
    receipt,
  });

  const refunds = await LoanRefund.find({ application: app._id }).sort({ createdAt: -1 });
  await respond(res, app, req.user, 'Payment submitted for approval', refunds);
});




// No login needed. Only the public terms of each open loan, never the repayment account.
export const listPublicLoans = asyncHandler(async (_req, res) => {
  const loans = await Loan.find({ status: 'active' })
    .sort({ createdAt: -1 })
    .select('name description institutionTypes minAmount maxAmount interestPercent accessPeriod repaymentMonths applicationFee requirePreviousRepaid');

  res.set('Cache-Control', 'public, max-age=60');
  sendSuccess(res, {
    loans: loans.map((loan) => ({
      id: String(loan._id),
      name: loan.name,
      description: loan.description,
      institutionTypes: loan.institutionTypes.map((id) => getInstitutionType(id)?.name || id),
      minAmount: loan.minAmount,
      maxAmount: loan.maxAmount,
      interestPercent: loan.interestPercent,
      accessPeriod: loan.accessPeriod,
      repaymentMonths: loan.repaymentMonths,
      applicationFee: loan.applicationFee,
      requirePreviousRepaid: loan.requirePreviousRepaid,
    })),
  });
});