const styles = {
  'Part-time': 'bg-sky-50 text-sky-700 ring-sky-200',
  Remote: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Internship: 'bg-violet-50 text-violet-700 ring-violet-200',
  Temporary: 'bg-amber-50 text-amber-800 ring-amber-200',
};

export default function WorkTypeBadge({ type }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[type] ?? 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
      {type}
    </span>
  );
}
