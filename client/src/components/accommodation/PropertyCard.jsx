import { Bath, BedDouble, BadgeCheck, Home, MapPin, Ruler } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PropertyCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
      <div className="aspect-[4/3] bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-3/4 rounded bg-slate-100" />
        <div className="h-4 w-1/2 rounded bg-slate-100" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}

function Spec({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
      <Icon className="size-4 text-brand-600" />{children}
    </span>
  );
}

export default function PropertyCard({ property: p }) {
  const place = [p.location.city, p.location.state].filter(Boolean).join(', ');
  const { bedrooms, bathrooms, area } = p.details;

  return (
    <Link
      to={`/accommodation/${p.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-brand-200"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {p.primaryImage ? (
          <img
            src={p.primaryImage}
            alt={p.title}
            loading="lazy"
            className="size-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center text-slate-300"><Home className="size-10" /></div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {p.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
              <BadgeCheck className="size-3.5" />Verified
            </span>
          )}
          {p.discount && (
            <span className="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
              {p.discount}% student discount
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-lg font-extrabold tracking-tight text-brand-700">
          {p.price.formatted}
          {p.purpose && <span className="ml-1.5 text-xs font-semibold capitalize text-slate-400">for {p.purpose}</span>}
        </p>
        <h3 className="mt-1 line-clamp-1 font-bold text-slate-900">{p.title}</h3>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
          <MapPin className="mt-0.5 size-4 shrink-0" /><span className="line-clamp-1">{p.location.address || place}</span>
        </p>

        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-4">
          {bedrooms != null && <Spec icon={BedDouble}>{bedrooms} {bedrooms === 1 ? 'bed' : 'beds'}</Spec>}
          {bathrooms != null && <Spec icon={Bath}>{bathrooms} {bathrooms === 1 ? 'bath' : 'baths'}</Spec>}
          {area != null && <Spec icon={Ruler}>{area} sqm</Spec>}
        </div>
      </div>
    </Link>
  );
}