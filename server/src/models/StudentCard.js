import mongoose from 'mongoose';

const studentCardSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    cardNumber: { type: String, required: true, unique: true },
    // awaiting_liveness: payment received but the verified face capture is missing (edge case)
    status: {
      type: String,
      enum: ['active', 'awaiting_liveness', 'suspended'],
      default: 'active',
    },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true },
    liveness: { type: mongoose.Schema.Types.ObjectId, ref: 'Liveness' },
    // Identity data frozen at issue time so the card never changes silently
    holder: {
      fullName: String,
      institution: String,
      department: String,
      matricNumber: String,
      level: String,
    },
    suspendedReason: String,
    suspendedAt: Date,
    issuedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

export default mongoose.model('StudentCard', studentCardSchema);
