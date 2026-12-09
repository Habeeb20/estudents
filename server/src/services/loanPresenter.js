import { getInstitutionType } from '../data/nigerianInstitutionFees.js';
import { checklist, missingItems } from './loanEligibility.service.js';

const file = (value) => (value?.url ? { url: value.url, format: value.format, uploadedAt: value.uploadedAt } : null);
const money = (value) => Math.round((Number(value) || 0) * 100) / 100;

export function presentRefund(refund) {
  const doc = refund.toObject ? refund.toObject() : refund;
  return {
    id: String(doc._id),
    amount: doc.amount,
    paidAt: doc.paidAt,
    bankName: doc.bankName,
    reference: doc.reference,
    note: doc.note,
    receipt: file(doc.receipt),
    status: doc.status,
    rejectionReason: doc.rejectionReason,
    createdAt: doc.createdAt,
    reviewedAt: doc.reviewedAt,
  };
}

export function presentApplication(app, { admin = false, refunds, agreementTemplate } = {}) {
  const doc = app.toObject ? app.toObject() : app;
  const loan = doc.loan?._id ? doc.loan : null; // present only when populated
  const disbursed = ['disbursed', 'repaid'].includes(doc.status);
  const steps = checklist(doc);

  const view = {
    id: String(doc._id),
    status: doc.status,
    createdAt: doc.createdAt,
    submittedAt: doc.submittedAt,
    loan: loan
      ? {
          id: String(loan._id),
          name: loan.name,
          minAmount: loan.minAmount,
          maxAmount: loan.maxAmount,
          institutionTypes: loan.institutionTypes.map((id) => ({ id, name: getInstitutionType(id)?.name || id })),
        }
      : null,
    loanName: doc.loanSnapshot?.name,
    terms: {
      interestPercent: doc.loanSnapshot?.interestPercent,
      repaymentMonths: doc.loanSnapshot?.repaymentMonths,
      accessPeriod: doc.loanSnapshot?.accessPeriod,
    },
    periodKey: doc.periodKey,
    institutionType: doc.institutionType,
    institutionTypeName: doc.institutionType ? getInstitutionType(doc.institutionType)?.name : undefined,
    amount: doc.amount,
    interestAmount: doc.interestAmount,
    totalRepayable: doc.totalRepayable,
    requiresCgpa: doc.requiresCgpa,
    levelAtApply: doc.levelAtApply,
    payoutAccount: doc.payoutAccount,
    documents: {
      schoolId: file(doc.documents?.schoolId),
      jambResult: file(doc.documents?.jambResult),
      admissionLetter: file(doc.documents?.admissionLetter),
      cgpaResult: file(doc.documents?.cgpaResult),
    },
    guarantors: (doc.guarantors || []).map((g) => ({
      fullName: g.fullName,
      phone: g.phone,
      email: g.email,
      relationship: g.relationship,
      address: g.address,
      occupation: g.occupation,
      idType: g.idType,
      idCard: file(g.idCard),
    })),
    agreement: {
      signed: Boolean(doc.agreement?.signature?.url),
      version: doc.agreement?.version,
      signedName: doc.agreement?.signedName,
      signedAt: doc.agreement?.signedAt,
      signature: file(doc.agreement?.signature),
    },
    fee: { amount: doc.fee?.amount, status: doc.fee?.status, paidAt: doc.fee?.paidAt },
    rejectionReason: doc.review?.rejectionReason,
    disbursedAt: doc.disbursement?.disbursedAt,
    dueDate: doc.dueDate,
    amountRepaid: doc.amountRepaid,
    outstanding: Math.max(money(doc.totalRepayable - doc.amountRepaid), 0),
    isOverdue: doc.status === 'disbursed' && Boolean(doc.dueDate) && new Date(doc.dueDate) < new Date(),
    repaymentAccount: disbursed || admin ? doc.loanSnapshot?.repaymentAccount : null,
    checklist: Object.fromEntries(Object.entries(steps).map(([key, list]) => [key, list.length === 0])),
    missing: doc.status === 'draft' ? missingItems(doc) : [],
    refunds: refunds?.map(presentRefund),
    agreementTemplate,
  };

  if (admin) {
    view.review = {
      docChecks: doc.review?.docChecks || [],
      schoolCheck: doc.review?.schoolCheck || { status: 'pending' },
      reviewedAt: doc.review?.reviewedAt,
    };
    view.disbursement = doc.disbursement;
    view.fee.reference = doc.fee?.paidReference;
    view.agreement.ip = doc.agreement?.ip;
  }
  return view;
}