import mongoose from 'mongoose';

const { Schema } = mongoose;

const loanRefundSchema = new Schema(
  {
    application: { type: Schema.Types.ObjectId, ref: 'LoanApplication', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
    paidAt: { type: Date, required: true }, // when the student made the transfer
    bankName: String, // bank the student paid from
    reference: String, // transaction reference on the receipt
    note: String,
    receipt: {
      url: String,
      publicId: String,
      resourceType: String,
      format: String,
      bytes: Number,
    },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    rejectionReason: String,
  },
  { timestamps: true },
);

export default mongoose.model('LoanRefund', loanRefundSchema);