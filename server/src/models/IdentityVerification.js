import mongoose from 'mongoose';

const identityVerificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['nin', 'bvn', 'voters_card', 'passport'], required: true },
    status: { type: String, enum: ['verified', 'mismatch', 'review', 'failed'], required: true },
    reason: String, // NAME_MISMATCH | DOB_MISMATCH | NOT_FOUND | IN_REVIEW

    // The full ID number is never stored. A keyed hash stops one ID being linked to two accounts,
    // and the masked value is what we show back to the student.
    idHash: { type: String, required: true, select: false },
    maskedId: { type: String, required: true },

    // What the government record says about the holder (no photo, no phone number)
    holder: {
      firstName: String,
      lastName: String,
      middleName: String,
      fullName: String,
      dateOfBirth: String, // YYYY-MM-DD
      gender: String,
    },

    // Comparison against the student's profile (dateOfBirth is null when either side is missing)
    match: {
      name: Boolean,
      dateOfBirth: { type: Boolean, default: null },
    },

    provider: {
      name: String,
      sessionId: String,
      reference: String,
      outcome: String,
      source: String, // provider | database | redis
      confidence: Number,
      cost: Number,
    },

    verifiedAt: Date,
  },
  { timestamps: true },
);

identityVerificationSchema.index({ user: 1, type: 1, createdAt: -1 });

// One verified record per ID type per student...
identityVerificationSchema.index(
  { user: 1, type: 1 },
  { unique: true, partialFilterExpression: { status: 'verified' } },
);
// ...and one student per ID number.
identityVerificationSchema.index(
  { type: 1, idHash: 1 },
  { unique: true, partialFilterExpression: { status: 'verified' } },
);

export default mongoose.model('IdentityVerification', identityVerificationSchema);