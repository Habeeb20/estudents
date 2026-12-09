import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    institutionTypes: {
      type: [String],
      validate: [(value) => value.length > 0, 'Choose at least one institution type'],
    },
    minAmount: { type: Number, required: true, min: 1000 },
    maxAmount: { type: Number, required: true },
    interestPercent: { type: Number, default: 0, min: 0, max: 100 }, // flat, added once
    accessPeriod: { type: String, enum: ['semester', 'yearly', 'session'], required: true },
    // true: a student can only apply when they have no unsettled loan. false: they can hold several.
    requirePreviousRepaid: { type: Boolean, default: true },
    repaymentMonths: { type: Number, required: true, min: 1, max: 60 }, // due this many months after disbursement
    applicationFee: { type: Number, default: 10000, min: 0 },
    repaymentAccount: {
      bankName: { type: String, required: true },
      accountNumber: { type: String, required: true },
      accountName: { type: String, required: true },
    },
    status: { type: String, enum: ['active', 'paused'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export default mongoose.model('Loan', loanSchema);