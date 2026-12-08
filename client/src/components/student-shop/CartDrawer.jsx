import { useEffect } from 'react';
import { ArrowRight, BadgePercent, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import QtyStepper from './QtyStepper.jsx';
import { naira } from './utils.js';

export default function CartDrawer() {
  const { items, count, originalTotal, total, savings, cartOpen, closeCart, setQuantity, removeItem, openCheckout } =
    useCart();

  useEffect(() => {
    if (!cartOpen) return undefined;
    const onKey = (event) => event.key === 'Escape' && closeCart();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [cartOpen, closeCart]);

  return (
    <div
      className={`fixed inset-0 z-50 transition-[visibility] duration-0 ${
        cartOpen ? 'visible delay-0' : 'pointer-events-none invisible delay-300'
      }`}
      aria-hidden={!cartOpen}
    >
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${
          cartOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
          cartOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-extrabold tracking-tight">Your cart</h2>
            {count > 0 && (
              <span className="rounded-full bg-brand-600/10 px-2.5 py-0.5 text-sm font-bold text-brand-700">{count}</span>
            )}
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="grid size-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100"
          >
            <X className="size-5" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="grid flex-1 place-items-center px-8 text-center">
            <div>
              <div className="mx-auto grid size-20 place-items-center rounded-full bg-slate-100 text-slate-400">
                <ShoppingBag className="size-9" />
              </div>
              <p className="mt-5 text-lg font-bold">Your cart is empty</p>
              <p className="mt-1 text-sm text-slate-500">Add some student deals and they’ll show up here.</p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-6 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Browse deals
              </button>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-6">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-5">
                  <div className="size-20 shrink-0 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
                    {item.image && <img src={item.image} alt={item.name} className="size-full object-cover" />}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <p className="line-clamp-2 text-sm font-bold leading-snug">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {naira(item.salePrice)} each{' '}
                      <span className="text-slate-400 line-through">{naira(item.price)}</span>
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-3">
                      <QtyStepper
                        value={item.quantity}
                        max={item.stock}
                        onChange={(next) => setQuantity(item.id, next)}
                        compact
                      />
                      <span className="text-base font-extrabold text-brand-700">{naira(item.salePrice * item.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="space-y-4 border-t border-slate-100 bg-slate-50 px-6 py-5">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-500">
                  <dt>Regular price</dt>
                  <dd>{naira(originalTotal)}</dd>
                </div>
                <div className="flex justify-between font-semibold text-emerald-700">
                  <dt className="flex items-center gap-1.5">
                    <BadgePercent className="size-4" />
                    Student discount
                  </dt>
                  <dd>−{naira(savings)}</dd>
                </div>
                <div className="flex justify-between text-slate-500">
                  <dt>Delivery</dt>
                  <dd>Confirmed by seller</dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold">
                  <dt>Total</dt>
                  <dd>{naira(total)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={openCheckout}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3.5 text-base font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98]"
              >
                Checkout
                <ArrowRight className="size-5" />
              </button>
              <button
                type="button"
                onClick={closeCart}
                className="w-full text-center text-sm font-semibold text-slate-500 transition hover:text-slate-800"
              >
                Continue shopping
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}