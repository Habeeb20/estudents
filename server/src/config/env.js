// import 'dotenv/config';

// const required = [
//   'MONGO_URI',
//   'JWT_ACCESS_SECRET',
//   'PAYSTACK_SECRET_KEY',
//   'CLOUDINARY_CLOUD_NAME',
//   'CLOUDINARY_API_KEY',
//   'CLOUDINARY_API_SECRET',
// ];

// const missing = required.filter((key) => !process.env[key]);
// if (missing.length) {
//   console.error(`Missing required environment variables: ${missing.join(', ')}`);
//   process.exit(1);
// }

// const num = (value, fallback) => (value !== undefined && value !== '' ? Number(value) : fallback);
// const clientUrls = (process.env.CLIENT_URL ?? 'http://localhost:5173')
//   .split(',')
//   .map((url) => url.trim())
//   .filter(Boolean);

// export const env = Object.freeze({
//   nodeEnv: process.env.NODE_ENV ?? 'development',
//   isProd: process.env.NODE_ENV === 'production',
//   port: num(process.env.PORT, 5000),
//   appName: process.env.APP_NAME ?? 'Campus Pass',
//   mongoUri: process.env.MONGO_URI,
//   clientUrls,
//   clientUrl: clientUrls[0],
//   jwt: {
//     accessSecret: process.env.JWT_ACCESS_SECRET,
//     accessExpiresIn: '15m',
//     refreshDays: num(process.env.REFRESH_TOKEN_DAYS, 7),
//   },
//   cookie: { sameSite: process.env.COOKIE_SAMESITE ?? 'lax' },
//   paystack: { secretKey: process.env.PAYSTACK_SECRET_KEY },
//   cloudinary: {
//     cloudName: process.env.CLOUDINARY_CLOUD_NAME,
//     apiKey: process.env.CLOUDINARY_API_KEY,
//     apiSecret: process.env.CLOUDINARY_API_SECRET,
//   },
//   smtp: {
//     host: process.env.SMTP_HOST,
//     port: num(process.env.SMTP_PORT, 587),
//     user: process.env.SMTP_USER,
//     pass: process.env.SMTP_PASS,
//     from: process.env.MAIL_FROM ?? 'Campus Pass <no-reply@example.com>',
//   },
//   face: { matchThreshold: num(process.env.FACE_MATCH_THRESHOLD, 0.5) },
//   ejobs: {
//     apiUrl: process.env.EJOBS_API_URL ?? 'https://backend.ejobs.com.ng/api',
//     webUrl: process.env.EJOBS_WEB_URL ?? 'https://ejobs.com.ng',
    
//     // Optional endpoint that returns one job with full details. Falls back to the listing fields.
//     detailPath: process.env.EJOBS_DETAIL_PATH ?? '/jobs/:id',
//   },

//   epropertyplus: {
//   apiUrl: process.env.EPROPERTYPLUS_API_URL || 'https://api.epropertyplus.ng/api',
//   webUrl: process.env.EPROPERTYPLUS_WEB_URL || 'https://epropertyplus.ng',
// },
//   card: { feeNgn: num(process.env.CARD_FEE_NGN, 10000), validityMonths: 12 },
// });



import 'dotenv/config';

const required = [
  'MONGO_URI',
  'JWT_ACCESS_SECRET',
  'PAYSTACK_SECRET_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const num = (value, fallback) => (value !== undefined && value !== '' ? Number(value) : fallback);
const clientUrls = (process.env.CLIENT_URL ?? 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: num(process.env.PORT, 5000),
  appName: process.env.APP_NAME ?? 'Campus Pass',
  mongoUri: process.env.MONGO_URI,
  clientUrls,
  clientUrl: clientUrls[0],
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpiresIn: '15m',
    refreshDays: num(process.env.REFRESH_TOKEN_DAYS, 7),
  },
  cookie: { sameSite: process.env.COOKIE_SAMESITE ?? 'lax' },
  paystack: { secretKey: process.env.PAYSTACK_SECRET_KEY },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: num(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM ?? 'Campus Pass <no-reply@example.com>',
  },
  face: { matchThreshold: num(process.env.FACE_MATCH_THRESHOLD, 0.5) },
  ejobs: {
    apiUrl: process.env.EJOBS_API_URL ?? 'https://backend.ejobs.com.ng/api',
    webUrl: process.env.EJOBS_WEB_URL ?? 'https://ejobs.com.ng',
    // Optional endpoint that returns one job with full details. Falls back to the listing fields.
    detailPath: process.env.EJOBS_DETAIL_PATH ?? '/jobs/:id',
  },
    epropertyplus: {
  apiUrl: process.env.EPROPERTYPLUS_API_URL || 'https://api.epropertyplus.ng/api',
  webUrl: process.env.EPROPERTYPLUS_WEB_URL || 'https://epropertyplus.ng',
},
  agent: { commissionNgn: num(process.env.AGENT_COMMISSION_NGN, 1000) },
  card: { feeNgn: num(process.env.CARD_FEE_NGN, 10000), validityMonths: 12 },
});
