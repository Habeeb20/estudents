import { APP_NAME } from '../../config.js';

export default function Logo({ light = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-9" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={light ? '#ffffff' : '#4f46e5'} />
        <path d="M32 16 12 26l20 10 20-10-20-10Zm-12 17v8c0 3 5 7 12 7s12-4 12-7v-8l-12 6-12-6Z" fill={light ? '#4f46e5' : '#fff'} />
        <circle cx="52" cy="22" r="4" fill="#f59e0b" />
      </svg>
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>{APP_NAME}</span>
    </span>
  );
}
