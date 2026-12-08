import mongoose from 'mongoose';

const livenessSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    challenges: [{ type: String }],
    status: {
      type: String,
      enum: ['pending', 'passed', 'failed', 'expired'],
      default: 'pending',
      index: true,
    },
    expiresAt: { type: Date, required: true },
    similarity: Number,
    distance: Number,
    image: { publicId: String },
    failureReason: String,
    completedAt: Date,
  },
  { timestamps: true },
);

export default mongoose.model('Liveness', livenessSchema);
