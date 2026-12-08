// import nodemailer from 'nodemailer';
// import { env } from '../config/env.js';

// let transporter;
// const getTransporter = () => {
//   if (!env.smtp.host) return null;
//   transporter ??= nodemailer.createTransport({
//     host: env.smtp.host,
//     port: env.smtp.port,
//     secure: env.smtp.port === 465,
//     auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
//   });
//   return transporter;
// };

// const resetTemplate = (name, link) => `
// <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;padding:32px;color:#0f172a">
//   <h2 style="margin:0 0 8px;color:#3730a3">${env.appName}</h2>
//   <p>Hi ${name},</p>
//   <p>We received a request to reset your password. This link works for 30 minutes.</p>
//   <p style="margin:28px 0">
//     <a href="${link}" style="background:#4f46e5;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">Reset password</a>
//   </p>
//   <p style="font-size:13px;color:#64748b">If you did not request this, you can safely ignore this email.</p>
// </div>`;

// export const sendPasswordResetEmail = async (user, link) => {
//   const mailer = getTransporter();
//   if (!mailer) {
//     console.log(`\n[mail] SMTP not configured. Password reset link for ${user.email}:\n${link}\n`);
//     return;
//   }
//   await mailer.sendMail({
//     from: env.smtp.from,
//     to: user.email,
//     subject: `Reset your ${env.appName} password`,
//     html: resetTemplate(user.firstName, link),
//   });
// };



import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter;
const getTransporter = () => {
  if (!env.smtp.host) return null;
  transporter ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
  return transporter;
};

const shell = (body) => `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;padding:32px;color:#0f172a">
  <h2 style="margin:0 0 8px;color:#3730a3">${env.appName}</h2>
  ${body}
</div>`;

const resetTemplate = (name, link) =>
  shell(`
  <p>Hi ${name},</p>
  <p>We received a request to reset your password. This link works for 30 minutes.</p>
  <p style="margin:28px 0">
    <a href="${link}" style="background:#4f46e5;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">Reset password</a>
  </p>
  <p style="font-size:13px;color:#64748b">If you did not request this, you can safely ignore this email.</p>`);

const otpTemplate = (name, otp, minutes) =>
  shell(`
  <p>Hi ${name},</p>
  <p>Use this code to verify your email address. It expires in ${minutes} minutes.</p>
  <p style="margin:28px 0;text-align:center">
    <span style="display:inline-block;background:#eef2ff;color:#3730a3;font-size:34px;font-weight:800;letter-spacing:10px;padding:16px 24px 16px 34px;border-radius:14px">${otp}</span>
  </p>
  <p style="font-size:13px;color:#64748b">Never share this code with anyone. ${env.appName} will never ask you for it. If you did not create an account, you can ignore this email.</p>`);

const deliver = async ({ to, subject, html, devNote }) => {
  const mailer = getTransporter();
  if (!mailer) {
    // No SMTP configured (local development): show the message in the server console instead.
    console.log(`\n[mail] SMTP not configured. ${devNote}\n`);
    return;
  }
  await mailer.sendMail({ from: env.smtp.from, to, subject, html });
};

export const sendPasswordResetEmail = (user, link) =>
  deliver({
    to: user.email,
    subject: `Reset your ${env.appName} password`,
    html: resetTemplate(user.firstName, link),
    devNote: `Password reset link for ${user.email}:\n${link}`,
  });

export const sendVerificationOtpEmail = (user, otp, minutes = 10) =>
  deliver({
    to: user.email,
    subject: `${otp} is your ${env.appName} verification code`,
    html: otpTemplate(user.firstName, otp, minutes),
    devNote: `Email verification code for ${user.email}: ${otp}`,
  });
