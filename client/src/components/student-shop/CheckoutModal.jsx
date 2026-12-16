// import { useEffect, useState } from 'react';
// import { Link } from 'react-router-dom';
// import toast from 'react-hot-toast';
// import {
//   BadgeCheck,
//   Check,
//   CheckCircle2,
//   ChevronLeft,
//   CreditCard,
//   Loader2,
//   Lock,
//   ShieldAlert,
//   X,
// } from 'lucide-react';
// import { getErrorMessage } from '../../api/client.js';
// import { startCheckout, verifyCheckout } from '../../api/studentShop.js';
// import { useAuth } from '../../context/AuthContext.jsx';
// import { useCart } from '../../context/CartContext.jsx';
// import { eligibilityAction, naira } from './utils.js';

// const STEPS = ['Delivery', 'Review & pay'];

// const loadPaystack = () =>
//   new Promise((resolve, reject) => {
//     if (window.PaystackPop) return resolve();
//     const script = document.createElement('script');
//     script.src = 'https://js.paystack.co/v2/inline.js';
//     script.onload = () => resolve();
//     script.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
//     document.body.appendChild(script);
//     return undefined;
//   });

// const validateDelivery = (form) => {
//   const errors = {};
//   if (form.fullName.trim().length < 3) errors.fullName = 'Enter your full name';
//   if (!/^(\+234|234|0)[789][01]\d{8}$/.test(form.phone.replace(/[\s-]/g, ''))) errors.phone = 'Enter a valid Nigerian phone number';
//   if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter a valid email address';
//   if (form.address.trim().length < 6) errors.address = 'Enter your delivery address';
//   if (!form.city.trim()) errors.city = 'Enter your city';
//   if (!form.state.trim()) errors.state = 'Enter your state';
//   return errors;
// };

// const inputClass = (error) =>
//   `w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-brand-600/30 ${
//     error ? 'border-red-400' : 'border-slate-200 focus:border-brand-600'
//   }`;

// function Field({ label, error, children }) {
//   return (
//     <label className="block">
//       <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
//       {children}
//       {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
//     </label>
//   );
// }

// function OrderSummary({ items, originalTotal, savings, total }) {
//   return (
//     <div>
//       <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Order summary</h3>
//       <ul className="mt-4 space-y-4">
//         {items.map((item) => (
//           <li key={item.id} className="flex items-center gap-3">
//             <div className="relative size-14 shrink-0">
//               <div className="size-full overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-200">
//                 {item.image && <img src={item.image} alt="" className="size-full object-cover" />}
//               </div>
//               <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
//                 {item.quantity}
//               </span>
//             </div>
//             <p className="line-clamp-2 flex-1 text-sm font-semibold">{item.name}</p>
//             <span className="text-sm font-bold">{naira(item.salePrice * item.quantity)}</span>
//           </li>
//         ))}
//       </ul>
//       <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
//         <div className="flex justify-between text-slate-500">
//           <dt>Regular price</dt>
//           <dd>{naira(originalTotal)}</dd>
//         </div>
//         <div className="flex justify-between font-semibold text-emerald-700">
//           <dt>Student discount</dt>
//           <dd>−{naira(savings)}</dd>
//         </div>
//         <div className="flex justify-between text-slate-500">
//           <dt>Delivery</dt>
//           <dd>Confirmed by seller</dd>
//         </div>
//         <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold">
//           <dt>Total</dt>
//           <dd>{naira(total)}</dd>
//         </div>
//       </dl>
//     </div>
//   );
// }

// export default function CheckoutModal() {
//   const { user } = useAuth();
//   const {
//     items,
//     originalTotal,
//     total,
//     savings,
//     eligibility,
//     refreshEligibility,
//     checkoutOpen,
//     closeCheckout,
//     openCart,
//     clearCart,
//   } = useCart();

//   const [shown, setShown] = useState(false);
//   const [step, setStep] = useState(0);
//   const [form, setForm] = useState({ fullName: '', phone: '', email: '', address: '', city: '', state: '', note: '' });
//   const [errors, setErrors] = useState({});
//   const [submitting, setSubmitting] = useState(false);
//   const [done, setDone] = useState(null);

//   useEffect(() => {
//     if (!checkoutOpen) {
//       setShown(false);
//       return undefined;
//     }
//     const frame = requestAnimationFrame(() => setShown(true));
//     setForm((prev) => ({
//       ...prev,
//       fullName: prev.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.fullName || user?.name || '',
//       email: prev.email || user?.email || '',
//       phone: prev.phone || user?.phone || user?.phoneNumber || '',
//     }));
//     return () => cancelAnimationFrame(frame);
//   }, [checkoutOpen, user]);

//   const close = () => {
//     if (submitting) return;
//     closeCheckout();
//     if (done) {
//       setDone(null);
//       setStep(0);
//     }
//   };

//   useEffect(() => {
//     if (!checkoutOpen) return undefined;
//     const onKey = (event) => event.key === 'Escape' && !submitting && close();
//     document.addEventListener('keydown', onKey);
//     document.body.style.overflow = 'hidden';
//     return () => {
//       document.removeEventListener('keydown', onKey);
//       document.body.style.overflow = '';
//     };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [checkoutOpen, submitting, done]);

//   if (!checkoutOpen) return null;

//   const blockedAction = eligibilityAction(eligibility.code);

//   const update = (key) => (event) => {
//     setForm((prev) => ({ ...prev, [key]: event.target.value }));
//     if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
//   };

//   const goNext = () => {
//     const found = validateDelivery(form);
//     setErrors(found);
//     if (Object.keys(found).length === 0) setStep(1);
//   };

//   const handlePay = async () => {
//     setSubmitting(true);
//     try {
//       // 1. Create the orders on Estores and start the Paystack transaction.
//       const checkout = await startCheckout({
//         items: items.map(({ id, quantity }) => ({ productId: id, quantity })),
//         delivery: form,
//       });

//       // 2. Open Paystack with the access code the server created.
//       await loadPaystack();
//       const popup = new window.PaystackPop();
//       popup.resumeTransaction(checkout.accessCode, {
//         onSuccess: async () => {
//           // 3. Ask the server to confirm the payment with Paystack.
//           try {
//             const { order } = await verifyCheckout(checkout.reference);
//             clearCart();
//             setDone({
//               reference: checkout.reference,
//               confirmed: order.paymentStatus === 'paid',
//               orderNumbers: (order.sellerOrders || []).map((entry) => entry.orderNumber).filter(Boolean),
//             });
//           } catch {
//             clearCart();
//             setDone({ reference: checkout.reference, confirmed: false, orderNumbers: [] });
//             toast.error(`We received your payment but couldn’t confirm the order yet. Keep reference ${checkout.reference}.`, {
//               duration: 10000,
//             });
//           } finally {
//             setSubmitting(false);
//           }
//         },
//         onCancel: () => setSubmitting(false),
//         onError: (error) => {
//           toast.error(error?.message || 'Payment failed. Please try again.');
//           setSubmitting(false);
//         },
//       });
//     } catch (err) {
//       toast.error(getErrorMessage(err));
//       if (err?.response?.status === 403) refreshEligibility(); // card status changed, update the banner
//       setSubmitting(false);
//     }
//   };

//   const reviewRow = (label, value, editStep) => (
//     <div className="flex items-start justify-between gap-4 py-3">
//       <div className="min-w-0">
//         <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
//         <div className="mt-1 text-sm font-medium text-slate-800">{value}</div>
//       </div>
//       <button type="button" onClick={() => setStep(editStep)} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">
//         Edit
//       </button>
//     </div>
//   );

//   return (
//     <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Checkout">
//       <div
//         onClick={close}
//         className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${shown ? 'opacity-100' : 'opacity-0'}`}
//       />

//       <div
//         className={`relative flex max-h-[100dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl transition duration-300 sm:max-h-[92vh] sm:rounded-3xl ${
//           shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
//         }`}
//       >
//         <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
//           <div className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
//             <Lock className="size-4 text-emerald-600" />
//             Secure checkout
//           </div>
//           <button type="button" onClick={close} aria-label="Close checkout" className="grid size-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100">
//             <X className="size-5" />
//           </button>
//         </header>

//         {done ? (
//           <div className="grid flex-1 place-items-center overflow-y-auto px-6 py-14 text-center">
//             <div className="max-w-sm">
//               <div className="mx-auto grid size-20 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
//                 <CheckCircle2 className="size-10" />
//               </div>
//               <h2 className="mt-6 text-2xl font-extrabold tracking-tight">
//                 {done.confirmed ? 'Order placed!' : 'Payment received'}
//               </h2>
//               <p className="mt-2 text-slate-500">
//                 {done.confirmed
//                   ? 'Your payment was successful and your order is now with the seller.'
//                   : 'We’re still confirming your order. It will show up in your orders shortly.'}
//               </p>
//               <p className="mt-5 inline-block rounded-xl bg-slate-100 px-4 py-2 font-mono text-sm font-bold tracking-wide">{done.reference}</p>
//               {done.orderNumbers.length > 0 && (
//                 <ul className="mt-3 space-y-1 text-sm text-slate-500">
//                   {done.orderNumbers.map((number) => (
//                     <li key={number} className="font-mono">{number}</li>
//                   ))}
//                 </ul>
//               )}
//               <button
//                 type="button"
//                 onClick={close}
//                 className="mt-8 w-full rounded-2xl bg-brand-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700"
//               >
//                 Continue shopping
//               </button>
//             </div>
//           </div>
//         ) : (
//           <div className="grid flex-1 overflow-y-auto lg:grid-cols-[1fr_22rem]">
//             <div className="p-6 sm:p-8">
//               {/* stepper */}
//               <ol className="mb-8 flex items-center">
//                 {STEPS.map((label, index) => (
//                   <li key={label} className="flex flex-1 items-center last:flex-none">
//                     <span className="flex items-center gap-2.5">
//                       <span
//                         className={`grid size-8 place-items-center rounded-full text-sm font-bold transition ${
//                           index < step ? 'bg-emerald-500 text-white' : index === step ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'
//                         }`}
//                       >
//                         {index < step ? <Check className="size-4" /> : index + 1}
//                       </span>
//                       <span className={`text-sm font-semibold ${index <= step ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
//                     </span>
//                     {index < STEPS.length - 1 && <span className={`mx-3 h-0.5 flex-1 rounded-full ${index < step ? 'bg-emerald-500' : 'bg-slate-100'}`} />}
//                   </li>
//                 ))}
//               </ol>

//               {!eligibility.loading && !eligibility.eligible && (
//                 <div className="mb-6 flex items-start gap-3 rounded-2xl bg-red-50 p-4 ring-1 ring-red-200">
//                   <ShieldAlert className="mt-0.5 size-5 shrink-0 text-red-600" />
//                   <div className="text-sm">
//                     <p className="font-bold text-red-800">You need an active student card to check out</p>
//                     <p className="mt-0.5 text-red-700/80">{eligibility.message}</p>
//                     {blockedAction && !blockedAction.retry && (
//                       <Link
//                         to={blockedAction.to}
//                         onClick={closeCheckout}
//                         className="mt-2 inline-block font-bold text-red-800 underline"
//                       >
//                         {blockedAction.label}
//                       </Link>
//                     )}
//                   </div>
//                 </div>
//               )}

//               {step === 0 && (
//                 <div className="space-y-5">
//                   <h2 className="text-xl font-extrabold tracking-tight">Where should we deliver?</h2>
//                   <div className="grid gap-4 sm:grid-cols-2">
//                     <Field label="Full name" error={errors.fullName}>
//                       <input value={form.fullName} onChange={update('fullName')} autoComplete="name" className={inputClass(errors.fullName)} />
//                     </Field>
//                     <Field label="Phone number" error={errors.phone}>
//                       <input value={form.phone} onChange={update('phone')} autoComplete="tel" inputMode="tel" placeholder="08012345678" className={inputClass(errors.phone)} />
//                     </Field>
//                   </div>
//                   <Field label="Email" error={errors.email}>
//                     <input value={form.email} onChange={update('email')} type="email" autoComplete="email" className={inputClass(errors.email)} />
//                   </Field>
//                   <Field label="Delivery address" error={errors.address}>
//                     <input value={form.address} onChange={update('address')} autoComplete="street-address" placeholder="House number, street, hostel or landmark" className={inputClass(errors.address)} />
//                   </Field>
//                   <div className="grid gap-4 sm:grid-cols-2">
//                     <Field label="City / area" error={errors.city}>
//                       <input value={form.city} onChange={update('city')} autoComplete="address-level2" className={inputClass(errors.city)} />
//                     </Field>
//                     <Field label="State" error={errors.state}>
//                       <input value={form.state} onChange={update('state')} autoComplete="address-level1" className={inputClass(errors.state)} />
//                     </Field>
//                   </div>
//                   <Field label="Note for the seller (optional)">
//                     <textarea value={form.note} onChange={update('note')} rows={2} className={inputClass(false)} />
//                   </Field>
//                 </div>
//               )}

//               {step === 1 && (
//                 <div>
//                   <h2 className="text-xl font-extrabold tracking-tight">Review and pay</h2>
//                   <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-5">
//                     {reviewRow(
//                       'Deliver to',
//                       <>
//                         <p>{form.fullName} · {form.phone}</p>
//                         <p className="text-slate-500">{form.address}, {form.city}, {form.state}</p>
//                       </>,
//                       0,
//                     )}
//                     <div className="flex items-center gap-4 py-4">
//                       <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
//                         <CreditCard className="size-5" />
//                       </span>
//                       <div>
//                         <p className="font-bold">Pay securely with Paystack</p>
//                         <p className="text-sm text-slate-500">Card, bank transfer or USSD. Online payment only.</p>
//                       </div>
//                     </div>
//                   </div>
//                   <p className="mt-5 flex items-center gap-2 text-sm text-slate-500">
//                     <BadgeCheck className="size-4 text-emerald-600" />
//                     Your student discount is applied to every item in this order.
//                   </p>
//                 </div>
//               )}

//               <div className="mt-8 flex items-center justify-between gap-3">
//                 {step > 0 ? (
//                   <button
//                     type="button"
//                     disabled={submitting}
//                     onClick={() => setStep(0)}
//                     className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
//                   >
//                     <ChevronLeft className="size-4" />
//                     Back
//                   </button>
//                 ) : (
//                   <button
//                     type="button"
//                     onClick={() => {
//                       closeCheckout();
//                       openCart();
//                     }}
//                     className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
//                   >
//                     <ChevronLeft className="size-4" />
//                     Back to cart
//                   </button>
//                 )}

//                 {step === 0 ? (
//                   <button
//                     type="button"
//                     onClick={goNext}
//                     className="rounded-2xl bg-brand-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98]"
//                   >
//                     Continue
//                   </button>
//                 ) : (
//                   <button
//                     type="button"
//                     disabled={submitting || items.length === 0 || !eligibility.eligible}
//                     onClick={handlePay}
//                     className="inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
//                   >
//                     {submitting ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
//                     {submitting ? 'Processing…' : `Pay ${naira(total)}`}
//                   </button>
//                 )}
//               </div>
//             </div>

//             <aside className="border-t border-slate-100 bg-slate-50 p-6 sm:p-8 lg:border-l lg:border-t-0">
//               <OrderSummary items={items} originalTotal={originalTotal} savings={savings} total={total} />
//             </aside>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }





import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  ShieldAlert,
  X,
} from 'lucide-react';
import { getErrorMessage } from '../../api/client.js';
import { startCheckout, verifyCheckout } from '../../api/studentShop.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { eligibilityAction, naira, storeLocation } from './utils.js';

const STEPS = ['Your details', 'Review & pay'];
const NO_ADDRESS = 'Address not provided. Contact the store before visiting.';

const loadPaystack = () =>
  new Promise((resolve, reject) => {
    if (window.PaystackPop) return resolve();
    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v2/inline.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(script);
    return undefined;
  });

const validateContact = (form) => {
  const errors = {};
  if (form.fullName.trim().length < 3) errors.fullName = 'Enter your full name';
  if (!/^(\+234|234|0)[789][01]\d{8}$/.test(form.phone.replace(/[\s-]/g, ''))) errors.phone = 'Enter a valid Nigerian phone number';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter a valid email address';
  return errors;
};

const groupByStore = (items) => {
  const map = new Map();
  items.forEach((item) => {
    const key = item.store?.id ?? 'unknown';
    if (!map.has(key)) map.set(key, { store: item.store, items: [] });
    map.get(key).items.push(item);
  });
  return [...map.values()];
};

const inputClass = (error) =>
  `w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-brand-600/30 ${
    error ? 'border-red-400' : 'border-slate-200 focus:border-brand-600'
  }`;

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}

function PickupBanner({ groups, confirmed = true, done = false }) {
  const multiple = groups.length > 1;
  return (
    <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-left">
      <p className="flex items-center gap-2 text-base font-extrabold text-amber-900">
        <MapPin className="size-5 shrink-0" />
        Pickup only: you collect {done ? 'your order' : 'this order'} at the store yourself
      </p>
      <p className="mt-1 text-sm text-amber-900/80">
        {!done && `Nothing is delivered. After paying, go to ${multiple ? 'each store' : 'the store'} below to collect your items.`}
        {done && confirmed && `Go to ${multiple ? 'each store' : 'the store'} below to collect your items.`}
        {done && !confirmed && 'Please wait until your order is confirmed before going to the store.'}
      </p>
      <ul className="mt-3 space-y-2">
        {groups.map(({ store, items }) => (
          <li key={store?.id ?? 'unknown'} className="rounded-xl bg-white p-3 ring-1 ring-amber-200">
            <p className="font-bold text-slate-900">{store?.name ?? 'Store'}</p>
            <p className="mt-0.5 flex items-start gap-1.5 text-sm text-slate-700">
              <MapPin className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <span>{storeLocation(store) || NO_ADDRESS}</span>
            </p>
            {store?.hours?.length > 0 && <p className="mt-1 text-xs text-slate-500">Open: {store.hours.join(' · ')}</p>}
            {store?.phone && <p className="mt-0.5 text-xs text-slate-500">Phone: {store.phone}</p>}
            <p className="mt-1 text-xs text-slate-500">{items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OrderSummary({ items, originalTotal, savings, total }) {
  return (
    <div>
      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Order summary</h3>
      <ul className="mt-4 space-y-4">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <div className="relative size-14 shrink-0">
              <div className="size-full overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-200">
                {item.image && <img src={item.image} alt="" className="size-full object-cover" />}
              </div>
              <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                {item.quantity}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
              {item.store?.name && <p className="truncate text-xs text-slate-500">at {item.store.name}</p>}
            </div>
            <span className="text-sm font-bold">{naira(item.salePrice * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
        <div className="flex justify-between text-slate-500">
          <dt>Regular price</dt>
          <dd>{naira(originalTotal)}</dd>
        </div>
        <div className="flex justify-between font-semibold text-emerald-700">
          <dt>Student discount</dt>
          <dd>−{naira(savings)}</dd>
        </div>
        <div className="flex justify-between text-slate-500">
          <dt>Fulfilment</dt>
          <dd className="font-semibold text-amber-700">Pickup at store · No delivery fee</dd>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold">
          <dt>Total</dt>
          <dd>{naira(total)}</dd>
        </div>
      </dl>
    </div>
  );
}

export default function CheckoutModal() {
  const { user } = useAuth();
  const {
    items,
    originalTotal,
    total,
    savings,
    eligibility,
    refreshEligibility,
    checkoutOpen,
    closeCheckout,
    openCart,
    clearCart,
  } = useCart();

  const [shown, setShown] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', note: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  const groups = useMemo(() => groupByStore(items), [items]);

  useEffect(() => {
    if (!checkoutOpen) {
      setShown(false);
      return undefined;
    }
    const frame = requestAnimationFrame(() => setShown(true));
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.fullName || user?.name || '',
      email: prev.email || user?.email || '',
      phone: prev.phone || user?.phone || user?.phoneNumber || '',
    }));
    return () => cancelAnimationFrame(frame);
  }, [checkoutOpen, user]);

  const close = () => {
    if (submitting) return;
    closeCheckout();
    if (done) {
      setDone(null);
      setStep(0);
      setForm((prev) => ({ ...prev, note: '' }));
    }
  };

  useEffect(() => {
    if (!checkoutOpen) return undefined;
    const onKey = (event) => event.key === 'Escape' && !submitting && close();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutOpen, submitting, done]);

  if (!checkoutOpen) return null;

  const blockedAction = eligibilityAction(eligibility.code);

  const update = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const goNext = () => {
    const found = validateContact(form);
    setErrors(found);
    if (Object.keys(found).length === 0) setStep(1);
  };

  const handlePay = async () => {
    // Capture now: the cart is cleared after payment but the buyer still needs the store addresses.
    const pickupGroups = groups;
    setSubmitting(true);
    try {
      // 1. Create the orders on Estores and start the Paystack transaction.
      const checkout = await startCheckout({
        items: items.map(({ id, quantity }) => ({ productId: id, quantity })),
        delivery: form,
        fulfilment: 'pickup',
      });

      // 2. Open Paystack with the access code the server created.
      await loadPaystack();
      const popup = new window.PaystackPop();
      popup.resumeTransaction(checkout.accessCode, {
        onSuccess: async () => {
          // 3. Ask the server to confirm the payment with Paystack.
          try {
            const { order } = await verifyCheckout(checkout.reference);
            clearCart();
            setDone({
              reference: checkout.reference,
              confirmed: order.paymentStatus === 'paid',
              orderNumbers: (order.sellerOrders || []).map((entry) => entry.orderNumber).filter(Boolean),
              groups: pickupGroups,
            });
          } catch {
            clearCart();
            setDone({ reference: checkout.reference, confirmed: false, orderNumbers: [], groups: pickupGroups });
            toast.error(`We received your payment but couldn’t confirm the order yet. Keep reference ${checkout.reference}.`, {
              duration: 10000,
            });
          } finally {
            setSubmitting(false);
          }
        },
        onCancel: () => setSubmitting(false),
        onError: (error) => {
          toast.error(error?.message || 'Payment failed. Please try again.');
          setSubmitting(false);
        },
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (err?.response?.status === 403) refreshEligibility(); // card status changed, update the banner
      setSubmitting(false);
    }
  };

  const reviewRow = (label, value, editStep) => (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <div className="mt-1 text-sm font-medium text-slate-800">{value}</div>
      </div>
      <button type="button" onClick={() => setStep(editStep)} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">
        Edit
      </button>
    </div>
  );

  const storeNames = groups.map((g) => g.store?.name).filter(Boolean).join(' & ');

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Checkout">
      <div
        onClick={close}
        className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${shown ? 'opacity-100' : 'opacity-0'}`}
      />

      <div
        className={`relative flex max-h-[100dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl transition duration-300 sm:max-h-[92vh] sm:rounded-3xl ${
          shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
        }`}
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <Lock className="size-4 text-emerald-600" />
            Secure checkout
          </div>
          <button type="button" onClick={close} aria-label="Close checkout" className="grid size-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </header>

        {done ? (
          <div className="flex-1 overflow-y-auto px-6 py-10">
            <div className="mx-auto max-w-lg text-center">
              <div className="mx-auto grid size-20 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
                <CheckCircle2 className="size-10" />
              </div>
              <h2 className="mt-6 text-2xl font-extrabold tracking-tight">
                {done.confirmed ? 'Order placed!' : 'Payment received'}
              </h2>
              <p className="mt-2 text-slate-500">
                {done.confirmed
                  ? 'Your payment was successful. Go to the store to collect your items.'
                  : 'We’re still confirming your order. It will show up in your orders shortly.'}
              </p>
              <p className="mt-5 inline-block rounded-xl bg-slate-100 px-4 py-2 font-mono text-sm font-bold tracking-wide">{done.reference}</p>
              {done.orderNumbers.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-slate-500">
                  {done.orderNumbers.map((number) => (
                    <li key={number} className="font-mono">{number}</li>
                  ))}
                </ul>
              )}
              {done.groups?.length > 0 && (
                <div className="mt-6">
                  <PickupBanner groups={done.groups} confirmed={done.confirmed} done />
                </div>
              )}
              <button
                type="button"
                onClick={close}
                className="mt-8 w-full rounded-2xl bg-brand-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700"
              >
                Continue shopping
              </button>
            </div>
          </div>
        ) : (
          <div className="grid flex-1 overflow-y-auto lg:grid-cols-[1fr_22rem]">
            <div className="p-6 sm:p-8">
              {/* stepper */}
              <ol className="mb-8 flex items-center">
                {STEPS.map((label, index) => (
                  <li key={label} className="flex flex-1 items-center last:flex-none">
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`grid size-8 place-items-center rounded-full text-sm font-bold transition ${
                          index < step ? 'bg-emerald-500 text-white' : index === step ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {index < step ? <Check className="size-4" /> : index + 1}
                      </span>
                      <span className={`text-sm font-semibold ${index <= step ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
                    </span>
                    {index < STEPS.length - 1 && <span className={`mx-3 h-0.5 flex-1 rounded-full ${index < step ? 'bg-emerald-500' : 'bg-slate-100'}`} />}
                  </li>
                ))}
              </ol>

              {!eligibility.loading && !eligibility.eligible && (
                <div className="mb-6 flex items-start gap-3 rounded-2xl bg-red-50 p-4 ring-1 ring-red-200">
                  <ShieldAlert className="mt-0.5 size-5 shrink-0 text-red-600" />
                  <div className="text-sm">
                    <p className="font-bold text-red-800">You need an active student card to check out</p>
                    <p className="mt-0.5 text-red-700/80">{eligibility.message}</p>
                    {blockedAction && !blockedAction.retry && (
                      <Link
                        to={blockedAction.to}
                        onClick={closeCheckout}
                        className="mt-2 inline-block font-bold text-red-800 underline"
                      >
                        {blockedAction.label}
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {items.length > 0 && (
                <div className="mb-6">
                  <PickupBanner groups={groups} />
                </div>
              )}

              {step === 0 && (
                <div className="space-y-5">
                  <h2 className="text-xl font-extrabold tracking-tight">Your contact details</h2>
                  <p className="-mt-3 text-sm text-slate-500">The store may call you about your pickup.</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" error={errors.fullName}>
                      <input value={form.fullName} onChange={update('fullName')} autoComplete="name" className={inputClass(errors.fullName)} />
                    </Field>
                    <Field label="Phone number" error={errors.phone}>
                      <input value={form.phone} onChange={update('phone')} autoComplete="tel" inputMode="tel" placeholder="08012345678" className={inputClass(errors.phone)} />
                    </Field>
                  </div>
                  <Field label="Email" error={errors.email}>
                    <input value={form.email} onChange={update('email')} type="email" autoComplete="email" className={inputClass(errors.email)} />
                  </Field>
                  <Field label="Note for the store (optional)">
                    <textarea value={form.note} onChange={update('note')} rows={2} className={inputClass(false)} />
                  </Field>
                </div>
              )}

              {step === 1 && (
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">Review and pay</h2>
                  <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-5">
                    {reviewRow(
                      'Collect from',
                      <>
                        <p>{form.fullName} · {form.phone}</p>
                        <p className="font-semibold text-amber-700">Pickup at {storeNames || 'the store'}</p>
                      </>,
                      0,
                    )}
                    <div className="flex items-center gap-4 py-4">
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
                        <CreditCard className="size-5" />
                      </span>
                      <div>
                        <p className="font-bold">Pay securely with Paystack</p>
                        <p className="text-sm text-slate-500">Card, bank transfer or USSD. Online payment only.</p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                    <BadgeCheck className="size-4 text-emerald-600" />
                    Your student discount is applied to every item in this order.
                  </p>
                </div>
              )}

              <div className="mt-8 flex items-center justify-between gap-3">
                {step > 0 ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setStep(0)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    <ChevronLeft className="size-4" />
                    Back
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      closeCheckout();
                      openCart();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                  >
                    <ChevronLeft className="size-4" />
                    Back to cart
                  </button>
                )}

                {step === 0 ? (
                  <button
                    type="button"
                    onClick={goNext}
                    className="rounded-2xl bg-brand-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98]"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting || items.length === 0 || !eligibility.eligible}
                    onClick={handlePay}
                    className="inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
                    {submitting ? 'Processing…' : `Pay ${naira(total)}`}
                  </button>
                )}
              </div>
            </div>

            <aside className="border-t border-slate-100 bg-slate-50 p-6 sm:p-8 lg:border-l lg:border-t-0">
              <OrderSummary items={items} originalTotal={originalTotal} savings={savings} total={total} />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}