import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Home, Search } from 'lucide-react';
import { getErrorMessage } from '../api/client.js';
import { accommodationApi } from '../api/services.js';
import PropertyCard, { PropertyCardSkeleton } from '../components/accommodation/PropertyCard.jsx';
import Alert from '../components/ui/Alert.jsx';

const PAGE_SIZE = 12;
const BEDROOM_OPTIONS = [
  { label: 'Any bedrooms', value: 0 },
  { label: '1+ bedroom', value: 1 },
  { label: '2+ bedrooms', value: 2 },
  { label: '3+ bedrooms', value: 3 },
];

const selectClass =
  'rounded-xl border-0 bg-white px-3.5 py-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-500';

export default function Accommodation() {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [bedrooms, setBedrooms] = useState(0);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [cities, setCities] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  // Go back to page 1 whenever a filter changes.
  useEffect(() => setPage(1), [q, city, bedrooms]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    // Small delay so typing in the search box doesn't fire a request per keystroke.
    const timer = setTimeout(() => {
      accommodationApi
        .list({ q: q || undefined, city: city || undefined, bedrooms: bedrooms || undefined, page, limit: PAGE_SIZE })
        .then((data) => {
          if (cancelled) return;
          setResult(data);
          setCities((prev) => (data.filters?.cities?.length ? data.filters.cities : prev));
        })
        .catch((err) => !cancelled && setError(getErrorMessage(err)))
        .finally(() => !cancelled && setLoading(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, city, bedrooms, page]);

  const properties = result?.properties ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl">
      {/* hero */}
      <section className="relative overflow-hidden rounded-2xl bg-brand-950 p-6 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-100 ring-1 ring-inset ring-white/20">
            <Home className="size-3.5" />Student accommodation
          </span>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Find a place to live near campus</h1>
          <p className="mt-2 text-brand-200">Verified listings and student discounts, all in one place.</p>
        </div>
      </section>

      {/* filters */}
      <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search accommodation</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title, area or address"
            className="w-full rounded-xl border-0 bg-white py-3 pl-10 pr-4 text-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500"
          />
        </label>
        <select value={city} onChange={(e) => setCity(e.target.value)} className={selectClass} aria-label="City">
          <option value="">All cities</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={bedrooms} onChange={(e) => setBedrooms(Number(e.target.value))} className={selectClass} aria-label="Bedrooms">
          {BEDROOM_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* results */}
      <div className="mt-6">
        {error && <Alert tone="error" title="We couldn’t load accommodation">{error}</Alert>}

        {!error && (
          <>
            {!loading && result && (
              <p className="mb-4 text-sm text-slate-500">
                {result.total} {result.total === 1 ? 'place' : 'places'} available
              </p>
            )}

            {loading && !result ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => <PropertyCardSkeleton key={i} />)}
              </div>
            ) : properties.length === 0 && !loading ? (
              <div className="rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200">
                <Home className="mx-auto size-10 text-slate-300" />
                <h2 className="mt-4 text-lg font-bold">No accommodation found</h2>
                <p className="mt-1 text-sm text-slate-500">Try a different search or clear your filters.</p>
              </div>
            ) : (
              <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
                {properties.map((p) => <PropertyCard key={p.id} property={p} />)}
              </div>
            )}

            {result && result.pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
                <button
                  type="button"
                  onClick={() => { setPage((p) => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" />Previous
                </button>
                <span className="text-sm text-slate-500">Page {result.page} of {result.pages}</span>
                <button
                  type="button"
                  onClick={() => { setPage((p) => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  disabled={page >= result.pages}
                  className="inline-flex items-center gap-1 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  Next<ChevronRight className="size-4" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}