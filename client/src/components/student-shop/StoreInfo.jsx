// import { BadgeCheck, Clock, MapPin, Phone, Star, Store } from 'lucide-react';
// import { storeLocation } from './utils.js';

// export function StoreSummary({ store }) {
//   if (!store) return null;
//   const location = storeLocation(store);
//   return (
//     <div className="mt-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100">
//       <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
//         <Store className="size-4 shrink-0 text-brand-600" />
//         <span className="truncate">{store.name}</span>
//         {store.verified && <BadgeCheck className="size-4 shrink-0 text-emerald-600" aria-label="Verified store" />}
//       </p>
//       <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
//         <MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
//         <span>{location || 'Address not provided. Contact the store before visiting.'}</span>
//       </p>
//     </div>
//   );
// }

// export function StoreDetails({ store }) {
//   if (!store) return null;
//   return (
//     <div className="space-y-2 rounded-2xl bg-slate-50 p-3 text-sm ring-1 ring-slate-100">
//       <p className="text-xs font-bold uppercase tracking-wider text-slate-400">About the store</p>
//       {store.description && <p className="text-slate-600">{store.description}</p>}
//       <ul className="space-y-1.5 text-slate-700">
//         {store.hours.length > 0 && (
//           <li className="flex items-start gap-2">
//             <Clock className="mt-0.5 size-4 shrink-0 text-slate-400" />
//             <span>{store.hours.join(' · ')}</span>
//           </li>
//         )}
//         {store.phone && (
//           <li className="flex items-center gap-2">
//             <Phone className="size-4 shrink-0 text-slate-400" />
//             <a href={`tel:${store.phone.replace(/\s/g, '')}`} className="font-semibold text-brand-700 hover:underline">
//               {store.phone}
//             </a>
//           </li>
//         )}
//         {store.rating != null && (
//           <li className="flex items-center gap-2">
//             <Star className="size-4 shrink-0 fill-amber-400 text-amber-400" />
//             {store.rating.toFixed(1)} ({store.reviewCount} review{store.reviewCount === 1 ? '' : 's'})
//           </li>
//         )}
//       </ul>
//       <div className="flex flex-wrap gap-1.5 pt-1">
//         {store.yearsInBusiness > 0 && (
//           <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold ring-1 ring-slate-200">
//             {store.yearsInBusiness} yrs in business
//           </span>
//         )}
//         {store.registered && (
//           <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold ring-1 ring-slate-200">
//             Registered business
//           </span>
//         )}
//         {store.addressVerified && (
//           <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
//             Address verified
//           </span>
//         )}
//       </div>
//     </div>
//   );
// }

import {
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Clock,
  Landmark,
  MapPin,
  Phone,
  Star,
  Store,
  Tag,
  Users,
} from 'lucide-react';
import { storeLocation } from './utils.js';

const NO_ADDRESS = 'Address not provided. Contact the store before visiting.';

const titleCase = (value = '') =>
  String(value)
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const memberSince = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' });
};

const Chip = ({ children, tone = 'plain' }) => (
  <span
    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
      tone === 'good' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-white text-slate-700 ring-slate-200'
    }`}
  >
    {children}
  </span>
);

function Row({ icon: Icon, label, children }) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <div className="text-sm text-slate-800">{children}</div>
      </div>
    </li>
  );
}

/** Compact block, always visible on the card. */
export function StoreSummary({ store }) {
  if (!store) return null;
  const location = storeLocation(store);

  return (
    <div className="mt-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100">
      <div className="flex items-center gap-2.5">
        {store.logo ? (
          <img src={store.logo} alt="" loading="lazy" className="size-9 shrink-0 rounded-full object-cover ring-1 ring-slate-200" />
        ) : (
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600/10 text-brand-700">
            <Store className="size-4" />
          </span>
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <span className="truncate">{store.name}</span>
            {store.verified && <BadgeCheck className="size-4 shrink-0 text-emerald-600" aria-label="Verified store" />}
          </p>
          {store.rating != null && (
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Star className="size-3 fill-amber-400 text-amber-400" />
              {store.rating.toFixed(1)} ({store.reviewCount})
            </p>
          )}
        </div>
      </div>

      <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
        <MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
        <span>{location || NO_ADDRESS}</span>
      </p>
    </div>
  );
}

/** Full block, shown when the card is expanded. */
export function StoreDetails({ store }) {
    console.log(store)
  if (!store) return null;

  const hours = store.hours ?? [];
  const industries = store.industries ?? [];
  const sellerTypes = store.sellerTypes ?? [];
  const productCategories = store.productCategories ?? [];
  const since = memberSince(store.memberSince);

  return (
    <div className="space-y-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">About the store</p>

      {store.description && <p className="text-sm text-slate-600">{store.description}</p>}

      {/* location */}
      <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
          <MapPin className="size-3.5" /> Location
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          <div className="col-span-2">
            <dt className="text-xs text-slate-400">Business address</dt>
            <dd className="font-semibold text-slate-800">{store.businessAddress || 'Not provided'}</dd>
          </div>
          {store.market && (
            <div className="col-span-2">
              <dt className="text-xs text-slate-400">Market</dt>
              <dd className="font-semibold text-slate-800">{store.market}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-slate-400">LGA</dt>
            <dd className="font-semibold text-slate-800">{store.lga || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">State</dt>
            <dd className="font-semibold text-slate-800">{store.state || '—'}</dd>
          </div>
        </dl>
      </div>

      <ul className="space-y-2.5">
        {hours.length > 0 && (
          <Row icon={Clock} label="Opening hours">
            {hours.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </Row>
        )}

        {store.phone && (
          <Row icon={Phone} label="Phone">
            <a href={`tel:${store.phone.replace(/[\s-]/g, '')}`} className="font-semibold text-brand-700 hover:underline">
              {store.phone}
            </a>
          </Row>
        )}

        {store.rating != null && (
          <Row icon={Star} label="Rating">
            {store.rating.toFixed(1)} / 5 · {store.reviewCount} review{store.reviewCount === 1 ? '' : 's'}
          </Row>
        )}

        {store.yearsInBusiness > 0 && (
          <Row icon={BriefcaseBusiness} label="Experience">
            {store.yearsInBusiness} year{store.yearsInBusiness === 1 ? '' : 's'} in business
          </Row>
        )}

        {store.staffCount > 0 && (
          <Row icon={Users} label="Team size">
            {store.staffCount} staff
          </Row>
        )}

        {since && (
          <Row icon={CalendarDays} label="On the platform since">
            {since}
          </Row>
        )}

        {industries.length > 0 && (
          <Row icon={Landmark} label="Industry">
            <div className="mt-1 flex flex-wrap gap-1.5">
              {industries.map((item) => (
                <Chip key={item}>{titleCase(item)}</Chip>
              ))}
            </div>
          </Row>
        )}

        {productCategories.length > 0 && (
          <Row icon={Tag} label="Sells">
            <div className="mt-1 flex flex-wrap gap-1.5">
              {productCategories.map((item) => (
                <Chip key={item}>{titleCase(item)}</Chip>
              ))}
            </div>
          </Row>
        )}
      </ul>

      <div className="flex flex-wrap gap-1.5 border-t border-slate-200 pt-3">
        {sellerTypes.map((type) => (
          <Chip key={type}>{titleCase(type)}</Chip>
        ))}
        {store.registered && <Chip>Registered business</Chip>}
        {store.verified && <Chip tone="good">Verified seller</Chip>}
        {store.addressVerified && <Chip tone="good">Address verified</Chip>}
        {!store.addressVerified && <Chip>Address not yet verified</Chip>}
      </div>
    </div>
  );
}