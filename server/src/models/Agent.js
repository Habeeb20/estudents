import mongoose from 'mongoose';

const agentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    // Generated when the agent is approved. Pending / rejected applicants have no code.
    code: { type: String, unique: true, sparse: true, uppercase: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    campus: { type: String, trim: true },
    motivation: { type: String, trim: true },
    commissionAmount: { type: Number, min: 0 }, // naira per paid card. Overrides the platform default when set
    bank: {
      bankName: String,
      accountNumber: String,
      accountName: String,
    },
    statusReason: String,
    approvedAt: Date,
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export default mongoose.model('Agent', agentSchema);
