import mongoose from 'mongoose';

const { Schema } = mongoose;

// Only Cloudinary strings are stored, never file bytes.
const fileSchema = new Schema(
  {
    url: String,
    publicId: String,
    resourceType: String,
    format: String,
    bytes: Number,
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const accountSchema = new Schema({ bankName: String, accountNumber: String, accountName: String }, { _id: false });

const guarantorSchema = new Schema(
  {
    fullName: String,
    phone: String,
    email: String,
    relationship: String,
    address: String,
    occupation: String,
    idType: { type: String, enum: ['nin', 'voters_card', 'drivers_license', 'passport', 'other'] },
    idCard: fileSchema,
  },
  { _id: false },
);

const docCheckSchema = new Schema({ key: String, verified: Boolean, note: String }, { _id: false });

const loanApplicationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    loan: { type: Schema.Types.ObjectId, ref: 'Loan', required: true },
    // Terms frozen when the student starts, so later edits by an admin never change an existing application
    loanSnapshot: {
      name: String,
      interestPercent: Number,
      repaymentMonths: Number,
      accessPeriod: String,
      repaymentAccount: accountSchema,
    },
    periodKey: { type: String, required: true }, // e.g. 2026/2027-S1, 2026/2027 or 2026

    institutionType: String,
    amount: { type: Number, required: true },
    interestAmount: { type: Number, default: 0 },
    totalRepayable: { type: Number, required: true },
    levelAtApply: String,
    requiresCgpa: { type: Boolean, default: false },
    payoutAccount: accountSchema,

    documents: {
      schoolId: fileSchema,
      jambResult: fileSchema,
      admissionLetter: fileSchema,
      cgpaResult: fileSchema,
    },
    guarantors: { type: [guarantorSchema], default: () => [{}, {}] },
    agreement: {
      version: String,
      signedName: String,
      signature: fileSchema,
      signedAt: Date,
      ip: String,
    },

    fee: {
      amount: { type: Number, required: true },
      status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
      references: { type: [String], default: [] },
      accessCode: String,
      paidReference: String,
      paidAt: Date,
    },

    status: {
      type: String,
      enum: ['draft', 'submitted', 'approved', 'rejected', 'disbursed', 'repaid', 'cancelled'],
      default: 'draft',
      index: true,
    },
    submittedAt: Date,

    review: {
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: Date,
      rejectionReason: String,
      docChecks: [docCheckSchema],
      schoolCheck: {
        status: { type: String, enum: ['pending', 'confirmed', 'not_found'], default: 'pending' },
        source: String,
        note: String,
        checkedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        checkedAt: Date,
      },
    },

    disbursement: {
      reference: String,
      note: String,
      disbursedAt: Date,
      recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
    dueDate: Date,
    amountRepaid: { type: Number, default: 0 },
    repaidAt: Date,
  },
  { timestamps: true },
);

loanApplicationSchema.index({ status: 1, createdAt: -1 });
loanApplicationSchema.index({ 'fee.references': 1 });
// A student can only have one open draft per loan and period
loanApplicationSchema.index(
  { user: 1, loan: 1, periodKey: 1 },
  { unique: true, partialFilterExpression: { status: 'draft' } },
);

export default mongoose.model('LoanApplication', loanApplicationSchema);