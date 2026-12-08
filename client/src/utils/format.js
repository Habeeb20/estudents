export const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount);

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const formatCardNumber = (value) => (value ? value.replace(/(\d{4})(?=\d)/g, '$1 ') : '•••• •••• ••••');

export const formatValidThru = (value) => {
  if (!value) return '--/--';
  const d = new Date(value);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(-2)}`;
};

export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const CURRENCY = { NGN: '₦', USD: '$', GBP: '£', EUR: '€' };

/** "20000-30000" + "NGN" -> "₦20,000 – ₦30,000" */
export const formatSalary = ({ currency, range } = {}) => {
  if (!range) return 'Salary not disclosed';
  const symbol = CURRENCY[currency] ?? (currency ? `${currency} ` : '');
  const parts = String(range).split(/\s*[-–]\s*/).map((p) => p.replace(/[,\s]/g, ''));
  if (parts.every((p) => /^\d+(\.\d+)?$/.test(p))) {
    return parts.map((p) => `${symbol}${Number(p).toLocaleString('en-NG')}`).join(' – ');
  }
  return `${symbol}${range}`;
};

export const timeAgo = (value) => {
  if (!value) return '';
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [name, size] of units) {
    const n = Math.floor(seconds / size);
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`;
  }
  return 'Just now';
};

export const daysLeft = (value) => (value ? Math.ceil((new Date(value).getTime() - Date.now()) / 86400000) : null);

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
