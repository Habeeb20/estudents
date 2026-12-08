import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, SearchX, WifiOff, X } from 'lucide-react';
import { getErrorMessage } from '../api/client.js';
import { jobsApi } from '../api/services.js';
import JobCard, { JobCardSkeleton } from '../components/jobs/JobCard.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';

const PAGE_SIZE = 12;

function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export default function Jobs() {
  const [q, setQ] = useState('');
  const [workType, setWorkType] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [filters, setFilters] = useState({ states: [], workTypes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const debouncedQ = useDebounced(q);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    jobsApi
      .list({ q: debouncedQ || undefined, workType: workType || undefined, state: state || undefined, page, limit: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setFilters(data.filters);
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, workType, state, page, attempt]);

  const change = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const hasFilters = Boolean(q || workType || state);
  const clear = () => {
    setQ('');
    setWorkType('');
    setState('');
    setPage(1);
  };
  const totalAll = filters.workTypes.reduce((n, t) => n + t.count, 0);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-brand-600">Student jobs</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Work that fits around your classes</h1>
        <p className="mt-2 max-w-2xl text-slate-500">Part-time, remote, internship and temporary roles from employers who are open to hiring students.</p>
      </header>

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => change(setQ)(e.target.value)}
              placeholder="Search by job title, company or industry"
              aria-label="Search jobs"
              className="block w-full rounded-xl border-0 bg-white py-3 pl-11 pr-4 text-sm shadow-sm ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-brand-600"
            />
          </div>
          <select
            value={state}
            onChange={(e) => change(setState)(e.target.value)}
            aria-label="Filter by state"
            className="rounded-xl border-0 bg-white py-3 pl-4 pr-9 text-sm shadow-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-inset focus:ring-brand-600 sm:w-52"
          >
            <option value="">All states</option>
            {filters.states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Work type">
          {[{ label: '', text: 'All', count: totalAll }, ...filters.workTypes.map((t) => ({ label: t.label, text: t.label, count: t.count }))].map((tab) => {
            const active = workType === tab.label;
            return (
              <button
                key={tab.text}
                role="tab"
                aria-selected={active}
                onClick={() => change(setWorkType)(tab.label)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30' : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'}`}
              >
                {tab.text}
                <span className={`ml-2 rounded-full px-1.5 py-0.5 text-xs ${active ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <Alert tone="error" title="We couldn’t load jobs">
          <p>{error}</p>
          <Button variant="secondary" icon={WifiOff} className="mt-3" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
        </Alert>
      )}

      {!error && (
        <>
          <div className="flex items-center justify-between text-sm text-slate-500" aria-live="polite">
            <span>{loading ? 'Loading jobs…' : `${result?.total ?? 0} ${result?.total === 1 ? 'job' : 'jobs'} found`}</span>
            {hasFilters && (
              <button onClick={clear} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"><X className="size-4" />Clear filters</button>
            )}
          </div>

          {loading && !result ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <JobCardSkeleton key={i} />)}</div>
          ) : result?.jobs.length ? (
            <div className={`grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
              {result.jobs.map((job) => <JobCard key={job.id} job={job} />)}
            </div>
          ) : (
            <div className="rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200">
              <SearchX className="mx-auto size-10 text-slate-300" />
              <h2 className="mt-4 text-lg font-bold">No jobs match your search</h2>
              <p className="mt-1 text-sm text-slate-500">Try a different keyword or clear your filters.</p>
              {hasFilters && <Button variant="secondary" className="mt-5" onClick={clear}>Clear filters</Button>}
            </div>
          )}

          {result && result.pages > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label="Pagination">
              <Button variant="secondary" icon={ChevronLeft} disabled={result.page <= 1 || loading} onClick={() => setPage(result.page - 1)}>Previous</Button>
              <span className="text-sm font-medium text-slate-500">Page {result.page} of {result.pages}</span>
              <Button variant="secondary" disabled={result.page >= result.pages || loading} onClick={() => setPage(result.page + 1)}>
                Next<ChevronRight className="size-4" />
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
