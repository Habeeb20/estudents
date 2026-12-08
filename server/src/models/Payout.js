import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema(
  {
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', required: true, index: true },
    amount: { type: Number, default: 0 }, // kobo
    commissionCount: { type: Number, default: 0 },
    reference: { type: String, required: true, trim: true }, // bank transfer reference / note
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bankSnapshot: { bankName: String, accountNumber: String, accountName: String },
  },
  { timestamps: true },
);

export default mongoose.model('Payout', payoutSchema);
