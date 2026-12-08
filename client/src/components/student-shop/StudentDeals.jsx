import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  BadgePercent,
  ChevronDown,
  GraduationCap,
  ImageOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
} from 'lucide-react';
import { fetchStudentDeals } from '../../api/studentShop.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import QtyStepper from './QtyStepper.jsx';
import { eligibilityAction, naira, prettify } from './utils.js';

const PENDING_KEY = 'student-shop-pending-item';

function DealCard({ deal, quantityInCart, onAdd, onQuantity }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  const soldOut = deal.stock <= 0;
  const lowStock = deal.stock > 0 && deal.stock <= 5;
  const image = deal.images[active];
  const panelId = `deal-details-${deal.id}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/10">
      {/* media */}
      <div className="relative aspect-[4/3] overflow-hidden bg-linear-to-br from-slate-100 to-slate-200">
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

        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-linear-to-r from-accent-400 to-accent-500 px-3 py-1 text-xs font-extrabold text-slate-900 shadow-lg shadow-accent-500/30">
          <BadgePercent className="size-3.5" />
          {deal.percent}% off
        </span>

        {(soldOut || lowStock) && (
          <span
            className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold backdrop-blur ${
              soldOut ? 'bg-slate-900/80 text-white' : 'bg-amber-100/95 text-amber-800'
            }`}
          >
            {soldOut ? 'Sold out' : `Only ${deal.stock} left`}
          </span>
        )}
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col p-5">
        <span className="w-fit rounded-full bg-brand-600/10 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
          {prettify(deal.category)}
        </span>
        <h3 className="mt-2.5 line-clamp-2 text-lg font-bold leading-snug text-slate-900">{deal.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <Store className="size-3.5" />
          <span className="truncate">{deal.seller}</span>
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-x-2.5 gap-y-1">
          <span className="text-2xl font-extrabold tracking-tight text-brand-700">{naira(deal.salePrice)}</span>
          <span className="pb-0.5 text-sm text-slate-400 line-through decoration-slate-400/70">{naira(deal.price)}</span>
        </div>
        <span className="mt-2 w-fit rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          You save {naira(deal.savings)}
        </span>

        {/* expandable details */}
        <div
          id={panelId}
          className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        >
          <div className="overflow-hidden">
            <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
              {deal.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{deal.description}</p>
              )}

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {deal.grade && (
                  <div>
                    <dt className="text-xs text-slate-400">Condition</dt>
                    <dd className="font-semibold text-slate-800">{prettify(deal.grade)}</dd>
                  </div>
                )}
                {deal.subCategory && (
                  <div>
                    <dt className="text-xs text-slate-400">Type</dt>
                    <dd className="font-semibold text-slate-800">{prettify(deal.subCategory)}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-slate-400">Availability</dt>
                  <dd className="font-semibold text-slate-800">{soldOut ? 'Out of stock' : `${deal.stock} in stock`}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Student price</dt>
                  <dd className="font-semibold text-slate-800">
                    {naira(deal.price)} − {deal.percent}%
                  </dd>
                </div>
              </dl>

              {deal.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {deal.images.map((url, index) => (
                    <button
                      key={url}
                      type="button"
                      aria-label={`Show image ${index + 1}`}
                      onClick={() => {
                        setActive(index);
                        setImageFailed(false);
                      }}
                      className={`size-14 shrink-0 overflow-hidden rounded-xl ring-2 transition ${
                        index === active ? 'ring-brand-600' : 'ring-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="" className="size-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand-700 transition hover:text-brand-800"
        >
          {open ? 'Hide details' : 'Show details'}
          <ChevronDown className={`size-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </button>

        {/* action */}
        <div className="mt-auto pt-5">
          {quantityInCart > 0 ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 p-2 ring-1 ring-emerald-200">
              <span className="pl-2 text-sm font-semibold text-emerald-800">In your cart</span>
              <QtyStepper value={quantityInCart} max={deal.stock} onChange={(next) => onQuantity(deal.id, next)} compact />
            </div>
          ) : (
            <button
              type="button"
              disabled={soldOut}
              onClick={() => onAdd(deal)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
            >
              <ShoppingCart className="size-4" />
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
      <div className="aspect-[4/3] bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-1/3 rounded-full bg-slate-200" />
        <div className="h-5 w-4/5 rounded-full bg-slate-200" />
        <div className="h-7 w-1/2 rounded-full bg-slate-200" />
        <div className="h-11 rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}

export default function StudentDeals({ variant = 'landing', initialCount, step = 4, loginPath = '/login' }) {
  const isLanding = variant === 'landing';
  const firstPage = initialCount ?? (isLanding ? 4 : 6);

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

  // After logging in, add the item the visitor originally tried to buy (if their card allows it).
  useEffect(() => {
    if (!user || deals.length === 0 || eligibility.loading) return;
    const pendingId = sessionStorage.getItem(PENDING_KEY);
    if (!pendingId) return;
    sessionStorage.removeItem(PENDING_KEY);

    if (!eligibility.eligible) {
      toast.error(eligibility.message || 'You need an active student card to shop student deals.');
      return;
    }
    const deal = deals.find((entry) => entry.id === pendingId);
    if (deal) {
      addItem(deal);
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
      toast.error(eligibility.message || 'You need an active student card to shop student deals.');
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

  const blockedAction = eligibilityAction(eligibility.code);
  const showBanner = Boolean(user) && !eligibility.loading && !eligibility.eligible;

  const cartButton = (
    <button
      type="button"
      onClick={openCart}
      className={`relative inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
        isLanding
          ? 'bg-white/10 text-white ring-1 ring-white/25 backdrop-blur hover:bg-white/20'
          : 'bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50'
      }`}
    >
      <ShoppingBag className="size-4" />
      Cart
      {count > 0 && (
        <span className="grid min-w-5 place-items-center rounded-full bg-accent-400 px-1.5 text-xs font-extrabold text-slate-900">
          {count}
        </span>
      )}
    </button>
  );

  return (
    <section className={isLanding ? 'mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16' : 'w-full'}>
      {isLanding ? (
        <div className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-600 via-brand-800 to-brand-950 px-6 py-10 text-white shadow-2xl shadow-brand-900/30 sm:px-10 sm:py-14">
          <div className="absolute -right-16 -top-24 size-72 rounded-full bg-brand-400/25 blur-3xl" />
          <div className="absolute -bottom-28 -left-10 size-72 rounded-full bg-accent-500/15 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }}
          />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ring-1 ring-white/20">
                <GraduationCap className="size-4 text-accent-400" />
                Student deals
              </span>
              <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Your student ID just got more powerful
                {maxPercent > 0 && (
                  <>
                    {' '}
                    — up to <span className="text-accent-400">{maxPercent}% off</span>
                  </>
                )}
              </h2>
              <p className="mt-4 max-w-xl text-base text-brand-200 sm:text-lg">
                Hand-picked products from Estores sellers at exclusive student prices.
                {!user && ' Log in with an active student card to add deals to your cart.'}
              </p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90">
                <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-accent-400" />Exclusive student pricing</li>
                <li className="flex items-center gap-2"><Truck className="size-4 text-accent-400" />Delivered by trusted sellers</li>
              </ul>
            </div>
            <div className="shrink-0">{cartButton}</div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              <GraduationCap className="size-7 text-brand-600" />
              Student deals
            </h2>
            <p className="mt-1.5 text-slate-500">Exclusive student prices on products from Estores sellers.</p>
          </div>
          {cartButton}
        </div>
      )}

      {showBanner && (
        <div
          ref={bannerRef}
          className="mt-8 flex flex-col gap-4 rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700">
              <ShieldAlert className="size-5" />
            </span>
            <div>
              <p className="font-bold text-amber-900">An active student card is needed to shop these deals</p>
              <p className="mt-0.5 text-sm text-amber-800/80">{eligibility.message}</p>
            </div>
          </div>
          {blockedAction &&
            (blockedAction.retry ? (
              <button
                type="button"
                onClick={refreshEligibility}
                className="shrink-0 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-amber-700"
              >
                {blockedAction.label}
              </button>
            ) : (
              <Link
                to={blockedAction.to}
                className="shrink-0 rounded-xl bg-amber-600 px-5 py-2.5 text-center text-sm font-bold text-white transition hover:bg-amber-700"
              >
                {blockedAction.label}
              </Link>
            ))}
        </div>
      )}

      {categories.length > 2 && status === 'ready' && (
        <div className="mt-8 flex gap-2 overflow-x-auto pb-1">
          {categories.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => changeCategory(entry)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                category === entry
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {entry === 'all' ? 'All deals' : prettify(entry)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-8">
        {status === 'loading' && (
          <div className={`grid gap-6 sm:grid-cols-2 ${isLanding ? 'lg:grid-cols-4' : 'xl:grid-cols-3'}`}>
            {Array.from({ length: isLanding ? 4 : 3 }, (_, index) => <SkeletonCard key={index} />)}
          </div>
        )}

        {status === 'error' && (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center ring-1 ring-slate-200">
            <AlertCircle className="mx-auto size-10 text-red-500" />
            <p className="mt-3 text-lg font-bold">We couldn’t load the deals</p>
            <p className="mt-1 text-sm text-slate-500">Check your connection and try again.</p>
            <button
              type="button"
              onClick={() => load()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && filtered.length === 0 && (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-10 text-center ring-1 ring-slate-200">
            <BadgePercent className="mx-auto size-10 text-brand-600" />
            <p className="mt-3 text-lg font-bold">No student deals right now</p>
            <p className="mt-1 text-sm text-slate-500">Sellers add new discounts all the time, so check back soon.</p>
          </div>
        )}

        {status === 'ready' && filtered.length > 0 && (
          <>
            <div className={`grid items-start gap-6 sm:grid-cols-2 ${isLanding ? 'lg:grid-cols-4' : 'xl:grid-cols-3'}`}>
              {shown.map((deal) => (
                <DealCard
                  key={deal.id}
                  deal={deal}
                  quantityInCart={quantities[deal.id] ?? 0}
                  onAdd={handleAdd}
                  onQuantity={setQuantity}
                />
              ))}
            </div>

            {(remaining > 0 || visible > firstPage) && (
              <div className="mt-10 flex flex-wrap justify-center gap-3">
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisible((value) => value + step)}
                    className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800"
                  >
                    Show more deals ({remaining} more)
                  </button>
                )}
                {visible > firstPage && (
                  <button
                    type="button"
                    onClick={() => setVisible(firstPage)}
                    className="rounded-2xl bg-white px-6 py-3 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
                  >
                    Show less
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {count > 0 && (
        <button
          type="button"
          onClick={openCart}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-3 rounded-full bg-slate-900 py-3 pl-4 pr-5 text-sm font-bold text-white shadow-2xl shadow-slate-900/30 transition hover:bg-slate-800 active:scale-95"
        >
          <span className="relative">
            <ShoppingBag className="size-5" />
            <span className="absolute -right-2 -top-2 grid min-w-4 place-items-center rounded-full bg-accent-400 px-1 text-[10px] font-extrabold text-slate-900">
              {count}
            </span>
          </span>
          View cart · {naira(total)}
        </button>
      )}
    </section>
  );
}