import { useEffect, useState } from 'react';
import {
  ArrowLeft, Bath, BadgeCheck, BedDouble, Check, CalendarClock, ExternalLink, Eye, Heart, Home, MapPin,
  MessageCircle, Ruler, SearchX, UserRound, Users,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getErrorMessage } from '../api/client.js';
import { accommodationApi } from '../api/services.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';

function Fact({ icon: Icon, label, value }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><Icon className="size-4" /></span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-semibold capitalize text-slate-900">{value}</dd>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function AccommodationDetails() {
  const { slug } = useParams();
  const [property, setProperty] = useState(null);
  const [error, setError] = useState(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setProperty(null);
    setError(null);
    setActive(0);
    window.scrollTo({ top: 0 });
    accommodationApi
      .get(slug)
      .then((data) => !cancelled && setProperty(data.property))
      .catch((err) => !cancelled && setError({ status: err.response?.status, message: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error?.status === 404) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200">
        <SearchX className="mx-auto size-10 text-slate-300" />
        <h1 className="mt-4 text-xl font-bold">This accommodation is no longer available</h1>
        <p className="mt-1 text-sm text-slate-500">It may have been taken or removed by the owner.</p>
        <Link to="/accommodation" className="mt-6 inline-block"><Button>Browse accommodation</Button></Link>
      </div>
    );
  }
  if (error) return <Alert tone="error" title="We couldn’t load this accommodation">{error.message}</Alert>;
  if (!property) return <Spinner label="Loading accommodation…" />;

  const p = property;
  const place = [p.location.address, p.location.city, p.location.state].filter(Boolean).join(', ');
  const images = p.images.length ? p.images : p.primaryImage ? [{ url: p.primaryImage }] : [];
  const { bedrooms, bathrooms, area, maxGuests, minimumStay } = p.details;

  const ctaClass =
    'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition';
  const interestedBtn = (className = '') => (
    <a
      href={p.listingUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${ctaClass} bg-brand-600 text-white shadow-sm shadow-brand-600/30 hover:bg-brand-700 ${className}`}
    >
      I’m interested<ExternalLink className="size-4" />
    </a>
  );
  const contactBtn = (className = '') => (
    <a
      href={p.listingUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${ctaClass} bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200 hover:bg-brand-100 ${className}`}
    >
      <MessageCircle className="size-4" />Contact owner
    </a>
  );

  return (
    <div className="pb-24 lg:pb-0">
      <Link to="/accommodation" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-slate-900">
        <ArrowLeft className="size-4" />All accommodation
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* gallery */}
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="relative aspect-[16/10] bg-slate-100">
              {images[active] ? (
                <img src={images[active].url} alt={p.title} className="size-full object-cover" />
              ) : (
                <div className="grid size-full place-items-center text-slate-300"><Home className="size-14" /></div>
              )}
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                {p.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
                    <BadgeCheck className="size-3.5" />Verified
                  </span>
                )}
                {p.discount && (
                  <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white shadow-sm">{p.discount}% student discount</span>
                )}
              </div>
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {images.map((img, i) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`Show photo ${i + 1}`}
                    className={`size-16 shrink-0 overflow-hidden rounded-lg ring-2 transition sm:size-20 ${i === active ? 'ring-brand-600' : 'ring-transparent opacity-70 hover:opacity-100'}`}
                  >
                    <img src={img.url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* title */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              {p.propertyType && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold capitalize text-brand-700 ring-1 ring-inset ring-brand-200">{p.propertyType}</span>}
              {p.purpose && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">For {p.purpose}</span>}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{p.title}</h1>
            <p className="mt-2 flex items-start gap-1.5 text-slate-500">
              <MapPin className="mt-0.5 size-4 shrink-0" />{place}
            </p>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-brand-700 lg:hidden">{p.price.formatted}</p>
          </section>

          {/* key facts */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Fact icon={BedDouble} label="Bedrooms" value={bedrooms} />
              <Fact icon={Bath} label="Bathrooms" value={bathrooms} />
              <Fact icon={Ruler} label="Area" value={area != null ? `${area} sqm` : null} />
              <Fact icon={Users} label="Max guests" value={maxGuests} />
              <Fact icon={CalendarClock} label="Minimum stay" value={minimumStay} />
              <Fact icon={Home} label="Category" value={p.category} />
              <Fact icon={UserRound} label="Listed by" value={p.ownerName} />
            </dl>
          </section>

          {p.description && (
            <Section title="About this place">
              <p className="whitespace-pre-line leading-relaxed text-slate-600">{p.description}</p>
            </Section>
          )}

          {p.amenities.length > 0 && (
            <Section title="Amenities">
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {p.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-2.5 text-sm text-slate-700">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600"><Check className="size-3.5" /></span>
                    {a}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Location">
            <p className="flex items-start gap-2 text-slate-600"><MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" />{place}</p>
            {p.location.mapUrl && (
              <a href={p.location.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                View on Google Maps<ExternalLink className="size-3.5" />
              </a>
            )}
          </Section>

          <p className="flex items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1"><Eye className="size-3.5" />{p.viewsCount} views</span>
            <span className="inline-flex items-center gap-1"><Heart className="size-3.5" />{p.likesCount} likes</span>
          </p>
        </div>

        {/* sticky sidebar (desktop) */}
        <aside className="hidden lg:sticky lg:top-6 lg:block">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Price{p.purpose && <span className="capitalize"> · for {p.purpose}</span>}</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-brand-700">{p.price.formatted}</p>
            {p.discount && (
              <p className="mt-2 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{p.discount}% student discount</p>
            )}
            <div className="mt-5 space-y-3">
              {interestedBtn('w-full')}
              {contactBtn('w-full')}
            </div>
            <p className="mt-3 text-center text-xs text-slate-400">You’ll continue on ePropertyPlus</p>
          </div>
        </aside>
      </div>

      {/* sticky action bar (mobile) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-brand-700">{p.price.formatted}</p>
            <p className="truncate text-xs text-slate-500">{p.title}</p>
          </div>
          {contactBtn('shrink-0 !px-3.5')}
          {interestedBtn('shrink-0 !px-3.5')}
        </div>
      </div>
    </div>
  );
}