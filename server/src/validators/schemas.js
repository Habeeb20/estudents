import { z } from 'zod';

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/\d/, 'Include a number');

const name = z.string().trim().min(2, 'Must be at least 2 characters').max(40, 'Too long');
const email = z.string().trim().toLowerCase().email('Enter a valid email address');
const phone = z
  .string()
  .trim()
  .regex(/^(\+234|0)[789][01]\d{8}$/, 'Enter a valid Nigerian phone number');

const currentYear = new Date().getFullYear();

export const registerSchema = z
  .object({
    firstName: name,
    lastName: name,
    email,
    phone,
    password,
    referralCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{6,12}$/, 'Referral codes are 6 to 12 letters or numbers')
      .optional(),
    consent: z.literal(true, {
      errorMap: () => ({ message: 'You must agree to the terms and biometric consent' }),
    }),
  })
  .strict();

export const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required') });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ password });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: password,
});

export const updateProfileSchema = z
  .object({
    firstName: name.optional(),
    lastName: name.optional(),
    phone: phone.optional(),
    institution: z.string().trim().min(3).max(120).optional(),
    department: z.string().trim().min(2).max(120).optional(),
    matricNumber: z.string().trim().min(4).max(30).optional(),
    level: z.enum(['100', '200', '300', '400', '500', '600']).optional(),
    graduationYear: z.coerce.number().int().min(currentYear).max(currentYear + 8).optional(),
    dateOfBirth: z.coerce.date().max(new Date(), 'Date of birth cannot be in the future').optional(),
  })
  .strict();

const objectId = z.string().regex(/^[a-f0-9]{24}$/, 'Invalid identifier');
const publicId = z.string().trim().min(10).max(200);

export const uploadSignatureSchema = z
  .object({ purpose: z.enum(['profile_photo', 'liveness']), sessionId: objectId.optional() })
  .strict();

export const savePhotoSchema = z.object({ publicId }).strict();

export const verifyLivenessSchema = z
  .object({
    sessionId: objectId,
    completed: z.array(z.enum(['blink', 'smile', 'turn_left', 'turn_right'])).max(6),
    publicId,
  })
  .strict();

const reason = z.string().trim().max(300);

export const adminStatusSchema = z
  .object({ status: z.enum(['active', 'suspended']), reason: reason.optional() })
  .strict()
  .refine((v) => v.status !== 'suspended' || (v.reason && v.reason.length >= 3), {
    message: 'Please give a reason for the suspension',
    path: ['reason'],
  });

export const adminCardStatusSchema = adminStatusSchema;

export const agentApplySchema = z
  .object({
    campus: z.string().trim().min(2).max(120).optional(),
    motivation: z.string().trim().min(10, 'Tell us a little more (at least 10 characters)').max(300),
  })
  .strict();

export const agentBankSchema = z
  .object({
    bankName: z.string().trim().min(2).max(60),
    accountNumber: z.string().trim().regex(/^\d{10}$/, 'Account number must be 10 digits'),
    accountName: z.string().trim().min(2).max(80),
  })
  .strict();

export const adminCreateAgentSchema = z
  .object({ email: z.string().trim().toLowerCase().email(), commissionAmount: z.number().int().min(0).max(10000).optional() })
  .strict();

export const adminAgentStatusSchema = z
  .object({ status: z.enum(['approved', 'rejected', 'suspended']), reason: reason.optional() })
  .strict()
  .refine((v) => v.status === 'approved' || (v.reason && v.reason.length >= 3), {
    message: 'Please give a reason',
    path: ['reason'],
  });

export const adminCommissionAmountSchema = z
  .object({ commissionAmount: z.number().int().min(0).max(10000).nullable() })
  .strict();

export const adminPayoutSchema = z.object({ reference: z.string().trim().min(3).max(80) }).strict();

export const adminCancelCommissionSchema = z.object({ reason: reason.min(3, 'Please give a reason') }).strict();

export const verifyEmailSchema = z
  .object({ email, otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code') })
  .strict();

export const resendOtpSchema = z.object({ email }).strict();
