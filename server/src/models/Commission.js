import mongoose from 'mongoose';

const commissionSchema = new mongoose.Schema(
  {
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // One commission per payment. The unique index makes recording idempotent.
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true, unique: true },
    amount: { type: Number, required: true }, // kobo
    status: { type: String, enum: ['pending', 'paid', 'cancelled'], default: 'pending', index: true },
    payout: { type: mongoose.Schema.Types.ObjectId, ref: 'Payout' },
    paidAt: Date,
    cancelReason: String,
  },
  { timestamps: true },
);

export default mongoose.model('Commission', commissionSchema);
