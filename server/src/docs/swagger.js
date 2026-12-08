import { env } from '../config/env.js';

const json = (schema) => ({ 'application/json': { schema } });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const ok = (description, data) => ({
  description,
  content: json({
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      message: { type: 'string' },
      ...(data && { data }),
    },
  }),
});
const err = (description) => ({ description, content: json(ref('Error')) });
const secured = [{ bearerAuth: [] }];
const common = { 401: err('Not authenticated'), 422: err('Validation failed') };

const idParam = (name, description) => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'string' },
  description,
});


// ---------- Admin + Agent documentation (generated from small helpers) ----------
const q = (name, description, schema = { type: 'string' }) => ({ name, in: 'query', schema, description });
const paging = [q('page', 'Page number', { type: 'integer', default: 1 }), q('limit', 'Items per page (max 100)', { type: 'integer', default: 20 })];
const body = (properties, required = []) => ({ required: true, content: json({ type: 'object', required, properties }) });
const op = (tag, summary, { description, parameters, requestBody, responses, security = secured } = {}) => ({
  tags: [tag],
  summary,
  ...(description && { description }),
  security,
  ...(parameters && { parameters }),
  ...(requestBody && { requestBody }),
  responses: responses ?? { 200: ok('Success'), 401: err('Not authenticated'), 403: err('Not allowed') },
});
const adminOnly = 'Requires a signed-in user with the `admin` role. Admin accounts are created only with `npm run seed:admin`.';
const idP = (what) => [idParam('id', what)];
const withReason = { status: { type: 'string' }, reason: { type: 'string', description: 'Required when suspending, rejecting or cancelling' } };

const adminPaths = {
  '/admin/stats': { get: op('Admin', 'Dashboard numbers', { description: `${adminOnly} Totals, onboarding funnel, 30-day signups and revenue series, face-check pass rate, agent and commission totals.` }) },
  '/admin/users': { get: op('Admin', 'List users', { description: adminOnly, parameters: [...paging, q('search', 'Name, email, phone, matric number or institution'), q('status', 'active | suspended'), q('role', 'student | admin'), q('card', 'issued | none')] }) },
  '/admin/users/{id}': { get: op('Admin', 'User detail', { description: `${adminOnly} Includes face-check history with signed image URLs. Each view is written to the audit log.`, parameters: idP('User id') }) },
  '/admin/users/{id}/status': {
    patch: op('Admin', 'Suspend or reactivate a student account', {
      description: `${adminOnly} Suspending signs the user out everywhere and blocks login and API access.`,
      parameters: idP('User id'),
      requestBody: body({ status: { type: 'string', enum: ['active', 'suspended'] }, reason: withReason.reason }, ['status']),
      responses: { 200: ok('Updated'), 403: err('Admin accounts cannot be changed here'), 422: err('Validation failed') },
    }),
  },
  '/admin/cards': { get: op('Admin', 'List student ID cards', { description: adminOnly, parameters: [...paging, q('search', 'Card number or holder'), q('status', 'active | awaiting_liveness | suspended | expired')] }) },
  '/admin/cards/{id}/status': {
    patch: op('Admin', 'Suspend or reactivate a card', {
      description: adminOnly,
      parameters: idP('Card id'),
      requestBody: body({ status: { type: 'string', enum: ['active', 'suspended'] }, reason: withReason.reason }, ['status']),
    }),
  },
  '/admin/payments': { get: op('Admin', 'List payments', { description: `${adminOnly} Also returns \`successfulTotal\` (naira) for the current filter.`, parameters: [...paging, q('search', 'Reference or payer'), q('status', 'pending | success | failed | abandoned'), q('from', 'From date (YYYY-MM-DD)'), q('to', 'To date (YYYY-MM-DD)')] }) },
  '/admin/payments/{id}/requery': { post: op('Admin', 'Re-check a payment with Paystack', { description: `${adminOnly} Issues the card and the agent commission if the money arrived.`, parameters: idP('Payment id') }) },
  '/admin/liveness': { get: op('Admin', 'List face-check attempts', { description: `${adminOnly} Similarity and failure reasons only. Images are never listed.`, parameters: [...paging, q('status', 'passed | failed | expired | pending'), q('user', 'Filter by user id')] }) },
  '/admin/audit-logs': { get: op('Admin', 'Audit trail of admin actions', { description: adminOnly, parameters: [...paging, q('action', 'Action prefix, e.g. user. or agent.')] }) },
  '/admin/agents': {
    get: op('Admin', 'List agents', { description: adminOnly, parameters: [...paging, q('search', 'Name, email or referral code'), q('status', 'pending | approved | rejected | suspended')] }),
    post: op('Admin', 'Add an agent directly', {
      description: `${adminOnly} The user must already have an account. They are approved immediately and get a referral code.`,
      requestBody: body({ email: { type: 'string', format: 'email' }, commissionAmount: { type: 'integer', description: 'Optional naira per paid card' } }, ['email']),
      responses: { 201: ok('Agent approved'), 404: err('No account with that email'), 409: err('Already an agent') },
    }),
  },
  '/admin/agents/{id}': { get: op('Admin', 'Agent detail with referrals, commissions and payouts', { description: adminOnly, parameters: idP('Agent id') }) },
  '/admin/agents/{id}/status': {
    patch: op('Admin', 'Approve, reject or suspend an agent', {
      description: `${adminOnly} Approving generates the referral code. Suspended agents earn no new commissions.`,
      parameters: idP('Agent id'),
      requestBody: body({ status: { type: 'string', enum: ['approved', 'rejected', 'suspended'] }, reason: withReason.reason }, ['status']),
    }),
  },
  '/admin/agents/{id}/commission': {
    patch: op('Admin', 'Set a custom commission per paid card', {
      description: `${adminOnly} Send \`null\` to go back to the platform default.`,
      parameters: idP('Agent id'),
      requestBody: body({ commissionAmount: { type: 'integer', nullable: true, example: 1500 } }, ['commissionAmount']),
    }),
  },
  '/admin/agents/{id}/payouts': {
    post: op('Admin', 'Record a payout and mark pending commissions as paid', {
      description: `${adminOnly} Pays every pending commission of the agent. The agent must have bank details.`,
      parameters: idP('Agent id'),
      requestBody: body({ reference: { type: 'string', description: 'Bank transfer reference or note' } }, ['reference']),
      responses: { 201: ok('Payout recorded'), 400: err('No bank details'), 409: err('Nothing to pay') },
    }),
  },
  '/admin/commissions/{id}/cancel': {
    patch: op('Admin', 'Cancel a pending commission', {
      description: `${adminOnly} Use for suspected self-referral or fraud.`,
      parameters: idP('Commission id'),
      requestBody: body({ reason: { type: 'string' } }, ['reason']),
      responses: { 200: ok('Cancelled'), 409: err('Only pending commissions can be cancelled') },
    }),
  },
};

const agentPaths = {
  '/agent/me': { get: op('Agent', 'My agent application / profile', { description: 'Returns `agent: null` if the user never applied.' }) },
  '/agent/apply': {
    post: op('Agent', 'Apply to become an agent', {
      requestBody: body({ campus: { type: 'string' }, motivation: { type: 'string', example: 'I am a course rep and know many students who need IDs.' } }, ['motivation']),
      responses: { 201: ok('Application submitted'), 409: err('Already applied or already an agent'), 422: err('Validation failed') },
    }),
  },
  '/agent/stats': { get: op('Agent', 'My referral funnel and earnings', { description: 'Approved agents only.' }) },
  '/agent/referrals': { get: op('Agent', 'Students I referred (name shown as first name + initial)', { description: 'Approved agents only.', parameters: paging }) },
  '/agent/commissions': { get: op('Agent', 'My commissions', { description: 'Approved agents only.', parameters: [...paging, q('status', 'pending | paid | cancelled')] }) },
  '/agent/payouts': { get: op('Agent', 'My payout history', { description: 'Approved agents only.', parameters: paging }) },
  '/agent/bank': {
    put: op('Agent', 'Save my payout bank details', {
      description: 'Approved agents only.',
      requestBody: body({ bankName: { type: 'string' }, accountNumber: { type: 'string', example: '0123456789' }, accountName: { type: 'string' } }, ['bankName', 'accountNumber', 'accountName']),
    }),
  },
};

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: `${env.appName} API`,
    version: '1.0.0',
    description:
      'Authentication, student profile, face liveness verification and Paystack-paid student ID card.\n\n' +
      '**Onboarding flow:** register → complete profile → upload profile photo → liveness check (face must match the photo) → pay → card issued and activated.\n\n' +
      'Authenticate protected routes with `Authorization: Bearer <accessToken>`. Access tokens last 15 minutes; renew them with `POST /auth/refresh` (httpOnly cookie).',
  },
  servers: [{ url: '/api/v1', description: 'Current server' }],
  tags: [
    { name: 'Auth', description: 'Registration, sign-in, sessions and password recovery' },
    { name: 'Profile', description: 'Student details, profile photo and password' },
    { name: 'Liveness', description: 'Face liveness challenge and face-to-photo matching' },
    { name: 'Payments', description: 'Paystack payment for the student ID card' },
    { name: 'Card', description: 'Student ID card' },
    { name: 'Agent', description: 'Referral agents: apply, referral code, referrals, commissions' },
    { name: 'Admin', description: 'Admin dashboard API (admin role required)' },
    { name: 'Uploads', description: 'Signed direct-to-Cloudinary uploads' },
    { name: 'Jobs', description: 'Student jobs (part-time, remote, internship, temporary) from eJobs' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: {
            type: 'array',
            items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } },
          },
          details: { type: 'object' },
        },
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          fullName: { type: 'string' },
          email: { type: 'string', format: 'email' },
          phone: { type: 'string', example: '08012345678' },
          institution: { type: 'string' },
          department: { type: 'string' },
          matricNumber: { type: 'string' },
          level: { type: 'string', enum: ['100', '200', '300', '400', '500', '600'] },
          graduationYear: { type: 'integer' },
          dateOfBirth: { type: 'string', format: 'date' },
          profilePhoto: { type: 'object', properties: { url: { type: 'string' }, uploadedAt: { type: 'string', format: 'date-time' } } },
        },
      },
      Onboarding: {
        type: 'object',
        properties: {
          steps: {
            type: 'array',
            items: {
              type: 'object',
              properties: { key: { type: 'string', enum: ['profile', 'photo', 'liveness', 'card'] }, done: { type: 'boolean' } },
            },
          },
          completed: { type: 'boolean' },
        },
      },
      ProfileResponse: {
        type: 'object',
        properties: { user: ref('User'), onboarding: ref('Onboarding') },
      },
      CardView: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['not_issued', 'active', 'awaiting_liveness', 'expired', 'suspended'] },
          fee: { type: 'object', properties: { amount: { type: 'number', example: 10000 }, currency: { type: 'string', example: 'NGN' } } },
          requirements: {
            type: 'object',
            properties: { profileComplete: { type: 'boolean' }, photoUploaded: { type: 'boolean' }, livenessPassed: { type: 'boolean' } },
          },
          card: {
            type: 'object',
            properties: {
              fullName: { type: 'string' },
              institution: { type: 'string' },
              department: { type: 'string' },
              matricNumber: { type: 'string' },
              level: { type: 'string' },
              cardNumber: { type: 'string', nullable: true, example: '482199370412' },
              issuedAt: { type: 'string', format: 'date-time', nullable: true },
              expiresAt: { type: 'string', format: 'date-time', nullable: true },
              photoUrl: { type: 'string', nullable: true, description: 'Signed URL of the verified liveness capture' },
              faceVerified: { type: 'boolean' },
            },
          },
        },
      },
    },
  },
  paths: {
    ...adminPaths,
    ...agentPaths,
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Create an account',
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['firstName', 'lastName', 'email', 'phone', 'password', 'consent'],
            properties: {
              firstName: { type: 'string', example: 'Amina' },
              lastName: { type: 'string', example: 'Bello' },
              email: { type: 'string', format: 'email', example: 'amina@example.com' },
              phone: { type: 'string', example: '08012345678' },
              password: { type: 'string', format: 'password', example: 'Str0ngPassw0rd' },
              consent: { type: 'boolean', example: true, description: 'Agreement to terms and biometric (face) processing' },
              referralCode: { type: 'string', example: 'AMIN7K2P', description: 'Optional agent referral code (from ?ref=CODE)' },
            },
          }),
        },
        responses: {
          201: ok('Account created. A 6-digit code was emailed. No session is started until the email is verified.', {
            type: 'object',
            properties: { email: { type: 'string' }, requiresVerification: { type: 'boolean', example: true }, emailSent: { type: 'boolean' } },
          }),
          409: err('Email already registered'),
          422: err('Validation failed'),
        },
      },
    },
    '/auth/verify-email': {
      post: {
        tags: ['Auth'],
        summary: 'Verify the email with the 6-digit code and sign in',
        description: 'The code lasts 10 minutes and allows 5 wrong attempts. On success the session starts (refresh cookie + access token).',
        requestBody: {
          required: true,
          content: json({ type: 'object', required: ['email', 'otp'], properties: { email: { type: 'string', format: 'email' }, otp: { type: 'string', example: '482913' } } }),
        },
        responses: {
          200: ok('Verified and signed in', { type: 'object', properties: { user: ref('User'), accessToken: { type: 'string' } } }),
          400: err('Wrong, expired or unknown code'),
          409: err('Already verified'),
          429: err('Too many wrong attempts'),
        },
      },
    },
    '/auth/resend-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Send a new verification code',
        description: 'One code per 60 seconds and at most 5 per hour. Same response whether or not the account exists.',
        requestBody: { required: true, content: json({ type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } }) },
        responses: { 200: ok('Code sent (if the account needs one)'), 429: err('Please wait before requesting another code (details.retryAfter seconds)') },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in',
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['email', 'password'],
            properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' } },
          }),
        },
        responses: {
          200: ok('Signed in', { type: 'object', properties: { user: ref('User'), accessToken: { type: 'string' } } }),
          401: err('Invalid email or password'),
          403: err('Account suspended, or email not verified (details.code = EMAIL_NOT_VERIFIED; a new code is sent)'),
          422: err('Validation failed'),
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Get a new access token using the refresh cookie',
        responses: {
          200: ok('New access token', { type: 'object', properties: { accessToken: { type: 'string' } } }),
          401: err('Session missing or expired'),
        },
      },
    },
    '/auth/logout': {
      post: { tags: ['Auth'], summary: 'Sign out and revoke the refresh token', responses: { 200: ok('Signed out') } },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Email a password reset link',
        description: 'Always returns 200, whether or not the email exists. The link is valid for 30 minutes.',
        requestBody: {
          required: true,
          content: json({ type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } }),
        },
        responses: { 200: ok('Reset email queued'), 422: err('Validation failed') },
      },
    },
    '/auth/reset-password/{token}': {
      post: {
        tags: ['Auth'],
        summary: 'Set a new password using a reset token',
        parameters: [idParam('token', 'Token from the reset email link')],
        requestBody: {
          required: true,
          content: json({ type: 'object', required: ['password'], properties: { password: { type: 'string', format: 'password' } } }),
        },
        responses: { 200: ok('Password updated'), 400: err('Invalid or expired token'), 422: err('Validation failed') },
      },
    },
    '/profile': {
      get: {
        tags: ['Profile'],
        summary: 'Get my profile and onboarding progress',
        security: secured,
        responses: { 200: ok('Profile', ref('ProfileResponse')), 401: common[401] },
      },
      patch: {
        tags: ['Profile'],
        summary: 'Update my profile',
        description: 'After the ID card is issued only `phone` can be changed.',
        security: secured,
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            properties: {
              firstName: { type: 'string' },
              lastName: { type: 'string' },
              phone: { type: 'string', example: '08012345678' },
              institution: { type: 'string', example: 'Obafemi Awolowo University' },
              department: { type: 'string', example: 'English Language' },
              matricNumber: { type: 'string', example: 'ENG/2020/1234' },
              level: { type: 'string', enum: ['100', '200', '300', '400', '500', '600'] },
              graduationYear: { type: 'integer', example: 2028 },
              dateOfBirth: { type: 'string', format: 'date', example: '2003-05-14' },
            },
          }),
        },
        responses: { 200: ok('Updated', ref('ProfileResponse')), 403: err('Identity fields are locked'), ...common, 409: err('Matric number already registered') },
      },
    },
    '/uploads/signature': {
      post: {
        tags: ['Uploads'],
        summary: 'Get a signed ticket to upload an image straight to Cloudinary',
        description:
          'The server fixes the folder, file name, delivery type and allowed formats (jpg, png, webp) and signs them, so the browser cannot change them. Post the image to `uploadUrl` as multipart form data with the returned fields, then send `public_id` from Cloudinary\'s response to the matching API.',
        security: secured,
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['purpose'],
            properties: {
              purpose: { type: 'string', enum: ['profile_photo', 'liveness'] },
              sessionId: { type: 'string', description: 'Required for `liveness`: the pending session id' },
            },
          }),
        },
        responses: {
          200: ok('Signed upload ticket', {
            type: 'object',
            properties: {
              cloudName: { type: 'string' },
              apiKey: { type: 'string' },
              timestamp: { type: 'integer' },
              signature: { type: 'string' },
              folder: { type: 'string' },
              public_id: { type: 'string' },
              type: { type: 'string', enum: ['upload', 'authenticated'] },
              allowed_formats: { type: 'string', example: 'jpg,png,webp' },
              uploadUrl: { type: 'string' },
              resultPublicId: { type: 'string' },
            },
          }),
          400: err('Invalid or expired session'),
          403: err('Photo locked after card issue'),
          ...common,
        },
      },
    },
    '/profile/photo': {
      post: {
        tags: ['Profile'],
        summary: 'Save the uploaded profile photo',
        description:
          'Send the Cloudinary `public_id` of an image uploaded with a signed ticket. The server downloads it, verifies it is a genuine JPG/PNG/WebP (magic bytes + full decode), requires exactly one clear face and stores the face template. Rejected images are deleted from Cloudinary. Saving a new photo invalidates earlier liveness checks.',
        security: secured,
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['publicId'],
            properties: { publicId: { type: 'string', example: 'student-platform/profile-photos/66f0..._1733560000000_ab12cd34ef' } },
          }),
        },
        responses: {
          200: ok('Photo saved', ref('ProfileResponse')),
          400: err('Invalid reference or not a valid image'),
          403: err('Photo locked after card issue'),
          422: err('No face, multiple faces or face too small'),
          401: common[401],
        },
      },
    },
    '/profile/password': {
      patch: {
        tags: ['Profile'],
        summary: 'Change my password',
        security: secured,
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['currentPassword', 'newPassword'],
            properties: { currentPassword: { type: 'string', format: 'password' }, newPassword: { type: 'string', format: 'password' } },
          }),
        },
        responses: { 200: ok('Password changed'), 400: err('Current password incorrect'), ...common },
      },
    },
    '/liveness/status': {
      get: {
        tags: ['Liveness'],
        summary: 'Latest liveness result',
        security: secured,
        responses: {
          200: ok('Status', {
            type: 'object',
            properties: {
              passed: { type: 'boolean' },
              similarity: { type: 'number', nullable: true, example: 87 },
              verifiedAt: { type: 'string', format: 'date-time', nullable: true },
              imageUrl: { type: 'string', nullable: true },
              locked: { type: 'boolean', description: 'True once the ID card is issued' },
            },
          }),
          401: common[401],
        },
      },
    },
    '/liveness/challenge': {
      post: {
        tags: ['Liveness'],
        summary: 'Start a liveness session',
        description:
          'Returns three random challenges (blink, smile, turn_left, turn_right) the client must complete on camera with MediaPipe Face Landmarker. The session expires after 3 minutes.',
        security: secured,
        responses: {
          200: ok('Session', {
            type: 'object',
            properties: {
              sessionId: { type: 'string' },
              challenges: { type: 'array', items: { type: 'string', enum: ['blink', 'smile', 'turn_left', 'turn_right'] } },
              expiresAt: { type: 'string', format: 'date-time' },
            },
          }),
          400: err('Profile photo missing'),
          409: err('Card already issued'),
          429: err('Too many failed attempts'),
          401: common[401],
        },
      },
    },
    '/liveness/verify': {
      post: {
        tags: ['Liveness'],
        summary: 'Verify the live capture against the profile photo',
        description:
          'Upload the front-facing capture to Cloudinary first (signed ticket with purpose `liveness`), then send its `public_id` here. The server checks challenge order, session expiry and timing, validates the image, finds exactly one face and compares it with the profile photo. On a match the capture becomes the ID card photo; otherwise it is deleted.',
        security: secured,
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['sessionId', 'completed', 'publicId'],
            properties: {
              sessionId: { type: 'string' },
              completed: { type: 'array', items: { type: 'string', enum: ['blink', 'smile', 'turn_left', 'turn_right'] }, example: ['smile', 'blink', 'turn_left'] },
              publicId: { type: 'string' },
            },
          }),
        },
        responses: {
          200: ok('Face verified', {
            type: 'object',
            properties: {
              liveness: {
                type: 'object',
                properties: {
                  status: { type: 'string', example: 'passed' },
                  similarity: { type: 'number', example: 88 },
                  verifiedAt: { type: 'string', format: 'date-time' },
                  imageUrl: { type: 'string' },
                },
              },
            },
          }),
          400: err('Invalid session, image or challenge results'),
          410: err('Session expired'),
          422: err('No face found, or the face does not match the profile photo'),
          401: common[401],
        },
      },
    },
    '/payments/initialize': {
      post: {
        tags: ['Payments'],
        summary: 'Start the ₦10,000 student ID card payment',
        description: 'Requires a complete profile, a profile photo and a passed liveness check. Redirect the user to `authorizationUrl`.',
        security: secured,
        responses: {
          200: ok('Payment initialised', {
            type: 'object',
            properties: { reference: { type: 'string' }, authorizationUrl: { type: 'string' }, amount: { type: 'number', example: 10000 } },
          }),
          400: err('Requirements not met'),
          409: err('Card already issued'),
          401: common[401],
        },
      },
    },
    '/payments/verify/{reference}': {
      get: {
        tags: ['Payments'],
        summary: 'Verify a payment and issue the card',
        description: 'Called by the client after Paystack redirects back. Idempotent.',
        security: secured,
        parameters: [idParam('reference', 'Payment reference')],
        responses: {
          200: ok('Result', {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['success', 'pending', 'failed', 'abandoned'] },
              cardIssued: { type: 'boolean' },
              cardStatus: { type: 'string', nullable: true },
            },
          }),
          404: err('Payment not found'),
          401: common[401],
        },
      },
    },
    '/payments': {
      get: { tags: ['Payments'], summary: 'My payment history', security: secured, responses: { 200: ok('Payments'), 401: common[401] } },
    },
    '/payments/webhook': {
      post: {
        tags: ['Payments'],
        summary: 'Paystack webhook',
        description: 'Authenticated with the `x-paystack-signature` HMAC-SHA512 header. Handles `charge.success`.',
        responses: { 200: { description: 'Acknowledged' }, 401: err('Invalid signature') },
      },
    },
    '/jobs': {
      get: {
        tags: ['Jobs'],
        summary: 'Student jobs',
        description:
          'Only active jobs that are open to students with work type Part-time, Remote, Internship or Temporary. Boosted jobs first, then newest. Cached for 5 minutes.',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Search title, company, industry, city or state' },
          { name: 'workType', in: 'query', schema: { type: 'string', enum: ['Part-time', 'Remote', 'Internship', 'Temporary'] } },
          { name: 'state', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12, maximum: 30 } },
        ],
        responses: { 200: ok('Jobs page'), 502: err('Upstream jobs service unavailable') },
      },
    },
    '/jobs/{id}': {
      get: {
        tags: ['Jobs'],
        summary: 'Full details of one student job',
        description: 'Includes `applyUrl` (https://ejobs.com.ng/jobs/:id#apply).',
        parameters: [idParam('id', 'Job id')],
        responses: { 200: ok('Job'), 404: err('Not found or no longer available') },
      },
    },
    '/card': {
      get: {
        tags: ['Card'],
        summary: 'My student ID card (or a preview before it is issued)',
        security: secured,
        responses: { 200: ok('Card view', ref('CardView')), 401: common[401] },
      },
    },
  },
};
