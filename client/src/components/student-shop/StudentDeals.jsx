import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle, BadgePercent, GraduationCap, ImageOff, MapPin,
  RefreshCw, ShieldAlert, ShieldCheck, ShoppingBag, ShoppingCart,
} from 'lucide-react';
import { fetchStudentDeals } from '../../api/studentShop.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import DealModal from './DealModal.jsx';
import QtyStepper from './QtyStepper.jsx';
import { StoreSummary } from './StoreInfo.jsx';
import { eligibilityAction, naira, prettify } from './utils.js';

const PENDING_KEY = 'student-shop-pending-item';
const NO_CARD = 'You need an active student card to shop student deals.';

// Fall back to the seller name if the API sends no store object.
const resolveStore = (deal) =>
  deal.store ??
  (typeof deal.seller === 'string' && deal.seller
    ? { id: deal.sellerId ?? deal.seller, name: deal.seller, address: '', hours: [] }
    : null);

function DealCard({ deal, quantityInCart, onAdd, onQuantity }) {
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const store = useMemo(() => resolveStore(deal), [deal]);
  const soldOut = deal.stock <= 0;
  const lowStock = !soldOut && deal.stock <= 5;
  const image = deal.images?.[0];

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200 transition hover:shadow-xl hover:shadow-brand-900/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {image && !imageFailed ? (
          <img
            src={image}
            alt={deal.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="size-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center text-slate-300">
            <ImageOff className="size-10" />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent-400 px-3 py-1 text-xs font-extrabold text-slate-900">
          <BadgePercent className="size-3.5" />
          {deal.percent}% off
        </span>
        {(soldOut || lowStock) && (
          <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${soldOut ? 'bg-slate-900/80 text-white' : 'bg-amber-100 text-amber-800'}`}>
            {soldOut ? 'Sold out' : `Only ${deal.stock} left`}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold text-brand-700">{prettify(deal.category)}</p>
        <h3 className="mt-1 line-clamp-2 text-lg font-bold leading-snug text-slate-900">{deal.name}</h3>
        <StoreSummary store={store} />
        <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-amber-800">
          <MapPin className="size-3.5" />
          Pickup at store only
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-x-2.5">
          <span className="text-2xl font-extrabold text-brand-700">{naira(deal.salePrice)}</span>
          <span className="pb-0.5 text-sm text-slate-400 line-through">{naira(deal.price)}</span>
        </div>
        <p className="text-xs font-semibold text-emerald-700">You save {naira(deal.savings)}</p>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="mt-3 w-fit text-sm font-semibold text-brand-700 underline-offset-4 hover:underline"
        >
          View details
        </button>

        <div className="mt-auto pt-4">
          {quantityInCart > 0 ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 p-2 ring-1 ring-emerald-200">
              <span className="pl-2 text-sm font-semibold text-emerald-800">In your cart</span>
              <QtyStepper value={quantityInCart} max={deal.stock} onChange={(next) => onQuantity(deal.id, next)} compact />
            </div>
          ) : (
            <button
              type="button"
              disabled={soldOut}
              onClick={() => onAdd({ ...deal, store })}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <ShoppingCart className="size-4" />
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
          )}
        </div>
      </div>

      {open && (
        <DealModal
          deal={deal}
          store={store}
          quantityInCart={quantityInCart}
          onAdd={onAdd}
          onQuantity={onQuantity}
          onClose={() => setOpen(false)}
        />
      )}
    </article>
  );
}

export default function StudentDeals({ variant = 'landing', initialCount, step = 4, loginPath = '/login' }) {
  const isLanding = variant === 'landing';
  const firstPage = initialCount ?? (isLanding ? 4 : 6);
  const gridCols = isLanding ? 'lg:grid-cols-4' : 'xl:grid-cols-3';

  const { user, loading: authLoading } = useAuth();
  const { items, count, total, addItem, setQuantity, openCart, eligibility, refreshEligibility } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const bannerRef = useRef(null);

  const [deals, setDeals] = useState([]);
  const [status, setStatus] = useState('loading');
  const [category, setCategory] = useState('all');
  const [visible, setVisible] = useState(firstPage);

  const load = useCallback(async (signal) => {
    setStatus('loading');
    try {
      setDeals(await fetchStudentDeals(signal));
      setStatus('ready');
    } catch (err) {
      if (err.name !== 'AbortError') setStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  // After login, add the item the visitor originally tried to buy.
  useEffect(() => {
    if (!user || deals.length === 0 || eligibility.loading) return;
    const pendingId = sessionStorage.getItem(PENDING_KEY);
    if (!pendingId) return;
    sessionStorage.removeItem(PENDING_KEY);

    if (!eligibility.eligible) {
      toast.error(eligibility.message || NO_CARD);
      return;
    }
    // sessionStorage holds strings, so compare as strings
    const deal = deals.find((entry) => String(entry.id) === pendingId);
    if (deal && deal.stock > 0) {
      addItem({ ...deal, store: resolveStore(deal) });
      toast.success(`${deal.name} added to your cart`);
      openCart();
    }
  }, [user, deals, eligibility, addItem, openCart]);

  const quantities = useMemo(() => Object.fromEntries(items.map((item) => [item.id, item.quantity])), [items]);
  const categories = useMemo(() => ['all', ...new Set(deals.map((deal) => deal.category).filter(Boolean))], [deals]);
  const maxPercent = useMemo(() => deals.reduce((max, deal) => Math.max(max, deal.percent), 0), [deals]);

  const filtered = category === 'all' ? deals : deals.filter((deal) => deal.category === category);
  const shown = filtered.slice(0, visible);
  const remaining = filtered.length - shown.length;

  const handleAdd = (deal) => {
    if (authLoading) return;
    if (!user) {
      sessionStorage.setItem(PENDING_KEY, deal.id);
      toast('Log in to add items to your cart', { icon: '🔒' });
      navigate(loginPath, { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    if (eligibility.loading) {
      toast('Checking your student card…');
      return;
    }
    if (!eligibility.eligible) {
      toast.error(eligibility.message || NO_CARD);
      bannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    addItem(deal);
    toast.success(`${deal.name} added to your cart`);
  };

  const changeCategory = (next) => {
    setCategory(next);
    setVisible(firstPage);
  };

  const action = eligibilityAction(eligibility.code);
  const showBanner = Boolean(user) && !eligibility.loading && !eligibility.eligible;
  const actionClass = 'shrink-0 rounded-xl bg-amber-600 px-5 py-2.5 text-center text-sm font-bold text-white hover:bg-amber-700';

  return (
    <section className={isLanding ? 'mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16' : 'w-full'}>
      <div className={`flex flex-wrap items-end justify-between gap-6 ${isLanding ? 'rounded-[2rem] bg-linear-to-br from-brand-600 to-brand-950 px-6 py-10 text-white sm:px-10 sm:py-14' : ''}`}>
        <div className="max-w-2xl">
          <h2 className={`flex items-start gap-2 font-extrabold tracking-tight ${isLanding ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-3xl'}`}>
            <GraduationCap className="mt-1 size-8 shrink-0 text-accent-400" />
            {isLanding ? `Student deals${maxPercent > 0 ? `, up to ${maxPercent}% off` : ''}` : 'Student deals'}
          </h2>
          <p className={`mt-3 ${isLanding ? 'text-brand-200 sm:text-lg' : 'text-slate-500'}`}>
            Student prices on products from Estores sellers. Collect from the seller’s store.
            {!user && ' Log in with an active student card to shop.'}
          </p>
          {isLanding && (
            <p className="mt-4 flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-accent-400" />
              Exclusive student pricing
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={openCart}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold ${isLanding ? 'bg-white/10 ring-1 ring-white/25 hover:bg-white/20' : 'bg-white ring-1 ring-slate-200 hover:bg-slate-50'}`}
        >
          <ShoppingBag className="size-4" />
          Cart{count > 0 && ` (${count})`}
        </button>
      </div>

      {showBanner && (
        <div ref={bannerRef} className="mt-8 flex flex-col gap-4 rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="size-6 shrink-0 text-amber-700" />
            <div>
              <p className="font-bold text-amber-900">An active student card is needed to shop these deals</p>
              <p className="text-sm text-amber-800">{eligibility.message}</p>
            </div>
          </div>
          {action &&
            (action.retry ? (
              <button type="button" onClick={refreshEligibility} className={actionClass}>{action.label}</button>
            ) : (
              <Link to={action.to} className={actionClass}>{action.label}</Link>
            ))}
        </div>
      )}

      {status === 'ready' && categories.length > 2 && (
        <div className="mt-8 flex gap-2 overflow-x-auto pb-1">
          {categories.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => changeCategory(entry)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category === entry ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
            >
              {entry === 'all' ? 'All deals' : prettify(entry)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-8">
        {status === 'loading' && (
          <div className={`grid gap-6 sm:grid-cols-2 ${gridCols}`}>
            {Array.from({ length: isLanding ? 4 : 3 }, (_, index) => (
              <div key={index} className="h-96 animate-pulse rounded-3xl bg-slate-200" />
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center ring-1 ring-slate-200">
            <AlertCircle className="mx-auto size-10 text-red-500" />
            <p className="mt-3 text-lg font-bold">We couldn’t load the deals</p>
            <p className="text-sm text-slate-500">Check your connection and try again.</p>
            <button type="button" onClick={() => load()} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">
              <RefreshCw className="size-4" />
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && filtered.length === 0 && (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-10 text-center ring-1 ring-slate-200">
            <BadgePercent className="mx-auto size-10 text-brand-600" />
            <p className="mt-3 text-lg font-bold">No student deals right now</p>
            <p className="text-sm text-slate-500">Sellers add new discounts all the time, so check back soon.</p>
          </div>
        )}

        {status === 'ready' && filtered.length > 0 && (
          <>
            <div className={`grid gap-6 sm:grid-cols-2 ${gridCols}`}>
              {shown.map((deal) => (
                <DealCard key={deal.id} deal={deal} quantityInCart={quantities[deal.id] ?? 0} onAdd={handleAdd} onQuantity={setQuantity} />
              ))}
            </div>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {remaining > 0 && (
                <button type="button" onClick={() => setVisible((value) => value + step)} className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800">
                  Show more deals ({remaining} more)
                </button>
              )}
              {visible > firstPage && (
                <button type="button" onClick={() => setVisible(firstPage)} className="rounded-2xl bg-white px-6 py-3 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                  Show less
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {count > 0 && (
        <button type="button" onClick={openCart} className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-3 rounded-full bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-2xl hover:bg-slate-800">
          <ShoppingBag className="size-5" />
          View cart ({count}) · {naira(total)}
        </button>
      )}
    </section>
  );
}