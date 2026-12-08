import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reference: { type: String, required: true, unique: true },
    purpose: { type: String, enum: ['student_id_card'], default: 'student_id_card' },
    amount: { type: Number, required: true }, // kobo
    currency: { type: String, default: 'NGN' },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed', 'abandoned'],
      default: 'pending',
    },
    authorizationUrl: String,
    accessCode: String,
    paystackTransactionId: String,
    channel: String,
    paidAt: Date,
    failureReason: String,
  },
  { timestamps: true },
);

export default mongoose.model('Payment', paymentSchema);
