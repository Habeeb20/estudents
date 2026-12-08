import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const styles = {
  error: ['bg-rose-50 text-rose-800 ring-rose-200', AlertCircle],
  success: ['bg-emerald-50 text-emerald-800 ring-emerald-200', CheckCircle2],
  info: ['bg-brand-50 text-brand-800 ring-brand-200', Info],
  warning: ['bg-amber-50 text-amber-900 ring-amber-200', AlertCircle],
};

export default function Alert({ tone = 'info', title, children, className = '' }) {
  const [classes, Icon] = styles[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl p-4 text-sm ring-1 ring-inset ${classes} ${className}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}
