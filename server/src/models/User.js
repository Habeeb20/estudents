// import mongoose from 'mongoose';
// import bcrypt from 'bcryptjs';

// const userSchema = new mongoose.Schema(
//   {
//     firstName: { type: String, required: true, trim: true },
//     lastName: { type: String, required: true, trim: true },
//     email: { type: String, required: true, unique: true, lowercase: true, trim: true },
//     phone: { type: String, required: true, trim: true },
//     password: { type: String, required: true, select: false },

//     institution: { type: String, trim: true },
//     department: { type: String, trim: true },
//     matricNumber: { type: String, trim: true, uppercase: true },
//     level: { type: String, enum: ['100', '200', '300', '400', '500', '600'] },
//     graduationYear: { type: Number },
//     dateOfBirth: { type: Date },

//     profilePhoto: {
//       url: String,
//       publicId: String,
//       uploadedAt: Date,
//       // 128-d face-api descriptor of the profile photo (biometric data, never exposed by the API)
//       descriptor: { type: [Number], select: false },
//     },

//     consent: {
//       biometric: { type: Boolean, default: false },
//       acceptedAt: Date,
//     },

//     passwordResetToken: { type: String, select: false },
//     passwordResetExpires: { type: Date, select: false },
//     refreshTokenHash: { type: String, select: false, index: true },
//     refreshTokenExpires: { type: Date, select: false },
//   },
//   { timestamps: true },
// );

// userSchema.index(
//   { institution: 1, matricNumber: 1 },
//   {
//     unique: true,
//     partialFilterExpression: { matricNumber: { $type: 'string' }, institution: { $type: 'string' } },
//   },
// );

// userSchema.pre('save', async function hashPassword(next) {
//   if (!this.isModified('password')) return next();
//   this.password = await bcrypt.hash(this.password, 12);
//   return next();
// });

// userSchema.methods.comparePassword = function comparePassword(candidate) {
//   return bcrypt.compare(candidate, this.password);
// };

// userSchema.methods.isProfileComplete = function isProfileComplete() {
//   return Boolean(
//     this.institution &&
//       this.department &&
//       this.matricNumber &&
//       this.level &&
//       this.graduationYear &&
//       this.dateOfBirth,
//   );
// };

// userSchema.virtual('fullName').get(function fullName() {
//   return `${this.firstName} ${this.lastName}`;
// });

// userSchema.set('toJSON', {
//   virtuals: true,
//   transform: (_doc, ret) => {
//     delete ret.password;
//     delete ret.__v;
//     delete ret.id;
//     delete ret.passwordResetToken;
//     delete ret.passwordResetExpires;
//     delete ret.refreshTokenHash;
//     delete ret.refreshTokenExpires;
//     if (ret.profilePhoto) delete ret.profilePhoto.descriptor;
//     return ret;
//   },
// });

// export default mongoose.model('User', userSchema);



import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true, select: false },

    emailVerified: { type: Boolean, default: false },
    emailVerifiedAt: Date,
    // One-time code for email verification. Only a keyed hash is stored, never the code itself.
    emailOtpHash: { type: String, select: false },
    emailOtpExpires: { type: Date, select: false },
    emailOtpAttempts: { type: Number, default: 0, select: false },
    emailOtpSentAt: { type: Date, select: false },
    emailOtpWindowStart: { type: Date, select: false },
    emailOtpSendCount: { type: Number, default: 0, select: false },

    role: { type: String, enum: ['student', 'admin'], default: 'student', index: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    suspendedReason: String,
    suspendedAt: Date,
    lastLoginAt: Date,

    // Set once at registration from an agent's referral code. Never editable afterwards.
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', index: true },
    referralCode: String,

    institution: { type: String, trim: true },
    department: { type: String, trim: true },
    matricNumber: { type: String, trim: true, uppercase: true },
    level: { type: String, enum: ['100', '200', '300', '400', '500', '600'] },
    graduationYear: { type: Number },
    dateOfBirth: { type: Date },

    profilePhoto: {
      url: String,
      publicId: String,
      uploadedAt: Date,
      // 128-d face-api descriptor of the profile photo (biometric data, never exposed by the API)
      descriptor: { type: [Number], select: false },
    },

    consent: {
      biometric: { type: Boolean, default: false },
      acceptedAt: Date,
    },

    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshTokenHash: { type: String, select: false, index: true },
    refreshTokenExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

userSchema.index(
  { institution: 1, matricNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { matricNumber: { $type: 'string' }, institution: { $type: 'string' } },
  },
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.isProfileComplete = function isProfileComplete() {
  return Boolean(
    this.institution &&
      this.department &&
      this.matricNumber &&
      this.level &&
      this.graduationYear &&
      this.dateOfBirth,
  );
};

userSchema.virtual('fullName').get(function fullName() {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    delete ret.id;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.refreshTokenHash;
    delete ret.refreshTokenExpires;
    delete ret.emailOtpHash;
    delete ret.emailOtpExpires;
    delete ret.emailOtpAttempts;
    delete ret.emailOtpSentAt;
    delete ret.emailOtpWindowStart;
    delete ret.emailOtpSendCount;
    if (ret.profilePhoto) delete ret.profilePhoto.descriptor;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
