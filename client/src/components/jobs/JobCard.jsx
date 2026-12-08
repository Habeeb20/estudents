import { ArrowUpRight, Clock, MapPin, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatSalary, timeAgo } from '../../utils/format.js';
import CompanyLogo from './CompanyLogo.jsx';
import WorkTypeBadge from './WorkTypeBadge.jsx';

export default function JobCard({ job }) {
  const place = [job.location.city, job.location.state].filter(Boolean).join(', ');
  return (
    <Link
      to={`/jobs/${job.id}`}
      className="group relative flex h-full flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-600/10 hover:ring-brand-300"
    >
      <div className="flex items-start justify-between gap-3">
        <CompanyLogo name={job.company.name} src={job.company.logo} />
        {job.isBoosted && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-400/15 px-2.5 py-1 text-xs font-bold text-accent-600 ring-1 ring-inset ring-accent-400/40">
            <Sparkles className="size-3" />Featured
          </span>
        )}
      </div>

      <h3 className="mt-4 line-clamp-2 text-base font-bold leading-snug text-slate-900 group-hover:text-brand-700">{job.title}</h3>
      <p className="mt-1 truncate text-sm text-slate-500">{job.company.name}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <WorkTypeBadge type={job.workType} />
        {place && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500"><MapPin className="size-3.5" />{place}</span>
        )}
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-slate-900">{formatSalary(job.salary)}</p>
          <p className="mt-1 flex items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1"><Clock className="size-3" />{timeAgo(job.createdAt)}</span>
            {job.openings && <span className="inline-flex items-center gap-1"><Users className="size-3" />{job.openings} {Number(job.openings) === 1 ? 'opening' : 'openings'}</span>}
          </p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
          <ArrowUpRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}

export function JobCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200" aria-hidden="true">
      <div className="size-12 rounded-xl bg-slate-200" />
      <div className="mt-4 h-4 w-4/5 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
      <div className="mt-5 flex gap-2"><div className="h-6 w-20 rounded-full bg-slate-100" /><div className="h-6 w-24 rounded-full bg-slate-100" /></div>
      <div className="mt-6 h-4 w-2/3 rounded bg-slate-200" />
    </div>
  );
}
