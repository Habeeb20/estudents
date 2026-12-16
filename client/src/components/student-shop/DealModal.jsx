import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, ImageOff, MapPin, Phone, Store, X } from 'lucide-react';
import QtyStepper from './QtyStepper.jsx';
import { naira, prettify, storeLocation } from './utils.js';

export default function DealModal({ deal, store, quantityInCart, onAdd, onQuantity, onClose }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  const soldOut = deal.stock <= 0;
  const image = deal.images[active];
  const location = store ? storeLocation(store) : '';

  // Native dialog gives focus trapping and Esc to close.
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const facts = [
    ['Condition', deal.grade && prettify(deal.grade)],
    ['Type', deal.subCategory && prettify(deal.subCategory)],
    ['Availability', soldOut ? 'Out of stock' : `${deal.stock} in stock`],
  ].filter(([, value]) => value);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-label={deal.name}
      className="m-auto mb-0 w-full max-w-4xl overflow-hidden rounded-t-3xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm sm:mb-auto sm:w-[calc(100%-3rem)] sm:rounded-3xl"
    >
      <div className="relative flex max-h-[90dvh] flex-col overflow-y-auto md:h-[36rem] md:flex-row md:overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/90 shadow ring-1 ring-slate-200 hover:bg-white"
        >
          <X className="size-5" />
        </button>

        {/* gallery */}
        <div className="flex shrink-0 flex-col gap-3 bg-slate-100 p-4 md:w-1/2">
          <div className="grid h-64 place-items-center md:h-auto md:min-h-0 md:flex-1">
            {image && !failed ? (
              <img src={image} alt={deal.name} onError={() => setFailed(true)} className="size-full min-h-0 object-contain" />
            ) : (
              <ImageOff className="size-10 text-slate-300" />
            )}
          </div>
          {deal.images.length > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto p-1">
              {deal.images.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  aria-label={`Show image ${index + 1}`}
                  onClick={() => {
                    setActive(index);
                    setFailed(false);
                  }}
                  className={`size-14 shrink-0 overflow-hidden rounded-xl bg-white ring-2 ${
                    index === active ? 'ring-brand-600' : 'ring-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* details */}
        <div className="flex min-w-0 flex-1 flex-col md:min-h-0">
          <div className="space-y-6 p-6 md:flex-1 md:overflow-y-auto">
            <header className="pr-8">
              <p className="text-sm font-semibold text-brand-700">{prettify(deal.category)}</p>
              <h3 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight">{deal.name}</h3>
              {deal.description && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{deal.description}</p>
              )}
            </header>

            <dl className="divide-y divide-slate-100 text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>

            {store && (
              <section className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  {store.logo ? (
                    <img src={store.logo} alt="" className="size-11 rounded-full object-cover" />
                  ) : (
                    <span className="grid size-11 place-items-center rounded-full bg-brand-600/10 text-brand-700">
                      <Store className="size-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-bold">
                      <span className="truncate">{store.name}</span>
                      {store.verified && <BadgeCheck className="size-4 shrink-0 text-emerald-600" aria-label="Verified store" />}
                    </p>
                    {store.market && <p className="text-xs text-slate-500">{store.market}</p>}
                  </div>
                </div>

                {store.description && <p className="mt-3 text-sm text-slate-600">{store.description}</p>}

                <p className="mt-3 flex items-start gap-2 text-sm">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <span>
                    <span className="font-semibold">Pick up here: </span>
                    {location || 'Address not provided. Contact the store first.'}
                  </span>
                </p>
                {store.addressVerified === false && (
                  <p className="ml-6 text-xs text-amber-700">This address is not yet verified.</p>
                )}
                {store.hours?.length > 0 && <p className="ml-6 text-xs text-slate-500">{store.hours.join(', ')}</p>}

                {store.phone && (
                  <a
                    href={`tel:${store.phone.replace(/[\s-]/g, '')}`}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-brand-700 ring-1 ring-slate-200 hover:bg-brand-600/5"
                  >
                    <Phone className="size-4" />
                    Call {store.phone}
                  </a>
                )}
              </section>
            )}
          </div>

          {/* price and action stay in view */}
          <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white p-4 sm:px-6">
            <div>
              <p className="text-2xl font-extrabold text-brand-700">{naira(deal.salePrice)}</p>
              <p className="text-xs text-slate-500">
                <span className="line-through">{naira(deal.price)}</span>
                <span className="ml-2 font-semibold text-emerald-700">You save {naira(deal.savings)}</span>
              </p>
            </div>
            {quantityInCart > 0 ? (
              <QtyStepper value={quantityInCart} max={deal.stock} onChange={(next) => onQuantity(deal.id, next)} compact />
            ) : (
              <button
                type="button"
                disabled={soldOut}
                onClick={() => {
                  onClose(); // so toasts and the eligibility banner are visible
                  onAdd({ ...deal, store });
                }}
                className="rounded-2xl bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400"
              >
                {soldOut ? 'Sold out' : 'Add to cart'}
              </button>
            )}
          </footer>
        </div>
      </div>
    </dialog>
  );
}