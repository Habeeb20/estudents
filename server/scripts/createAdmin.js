/**
 * Creates the first admin, or promotes an existing account.
 * Admins can ONLY be created here, never through the public API.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='Str0ng-Passw0rd!' npm run seed:admin
 *   npm run seed:admin -- you@example.com 'Str0ng-Passw0rd!' Ada Obi
 *   npm run seed:admin -- you@example.com --reset-password 'NewPassw0rd!'   (change an existing admin's password)
 */
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import User from '../src/models/User.js';

const args = process.argv.slice(2).filter((a) => a !== '--reset-password');
const resetPassword = process.argv.includes('--reset-password');
const [emailArg, passwordArg, firstName = 'Platform', lastName = 'Admin'] = args;

const email = (emailArg ?? process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const password = passwordArg ?? process.env.ADMIN_PASSWORD ?? '';

const fail = (message) => {
  console.error(`\n  ${message}\n`);
  process.exit(1);
};

if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Provide a valid email (ADMIN_EMAIL or first argument).');

await mongoose.connect(env.mongoUri);
try {
  let user = await User.findOne({ email }).select('+password');

  if (!user) {
    if (password.length < 10 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      fail('A new admin needs a password of at least 10 characters with upper case, lower case and a number.');
    }
    user = await User.create({
      firstName, lastName, email, phone: '08000000000', password, role: 'admin', status: 'active', emailVerified: true, emailVerifiedAt: new Date(),
    });
    console.log(`\n  Admin created: ${email}\n`);
  } else {
    user.role = 'admin';
    user.status = 'active';
    user.emailVerified = true;
    if (resetPassword) {
      if (password.length < 10) fail('Pass the new password (at least 10 characters) after --reset-password.');
      user.password = password;
    }
    await user.save();
    console.log(`\n  ${email} is now an admin${resetPassword ? ' and the password was reset' : ''}.\n`);
  }
} finally {
  await mongoose.disconnect();
}
