export const PHONE_RE = /^(\+234|234|0)[789][01]\d{8}$/;
export const cleanText = (value, max = 200) => String(value ?? '').trim().slice(0, max);
export const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;
export const naira = (value) => `₦${Number(value || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
export const normPhone = (value) => String(value ?? '').replace(/\D/g, '').slice(-10);
export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const addMonths = (date, months) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
};