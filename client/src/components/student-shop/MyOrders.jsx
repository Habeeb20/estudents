// // estudent/client/.../MyOrders.jsx
// import { useCallback, useEffect, useState } from 'react';
// import api from '../../api/client';
// import { toast } from 'sonner';

// const STEPS = [
//   { key: 'confirmed', label: 'Confirmed' },
//   { key: 'processing', label: 'Preparing' },
//   { key: 'shipped', label: 'On the way' },
//   { key: 'delivered', label: 'Delivered' },
// ];
// const TONE = {
//   awaiting_payment: 'bg-gray-100 text-gray-600',
//   placed: 'bg-amber-100 text-amber-700',
//   pending: 'bg-amber-100 text-amber-700',
//   confirmed: 'bg-blue-100 text-blue-700',
//   processing: 'bg-indigo-100 text-indigo-700',
//   shipped: 'bg-purple-100 text-purple-700',
//   delivered: 'bg-emerald-100 text-emerald-700',
//   cancelled: 'bg-red-100 text-red-700',
// };
// const LABEL = { awaiting_payment: 'Awaiting payment', processing: 'Preparing', shipped: 'On the way' };
// const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
// const fdate = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
// const statusText = (s) => LABEL[s] || s.charAt(0).toUpperCase() + s.slice(1);

// const Badge = ({ s }) => (
//   <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE[s] || TONE.pending}`}>{statusText(s)}</span>
// );

// function Progress({ status }) {
//   if (status === 'cancelled') return null;
//   const idx = status === 'pending' || status === 'placed' ? -1 : STEPS.findIndex((s) => s.key === status);
//   return (
//     <div className="flex items-start">
//       {STEPS.map((s, i) => (
//         <div key={s.key} className="flex flex-1 items-start last:flex-none">
//           <div className="flex w-14 flex-col items-center text-center">
//             <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${i <= idx ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow' : 'bg-gray-200 text-gray-400'}`}>
//               {i <= idx ? '✓' : i + 1}
//             </div>
//             <span className={`mt-1 text-[11px] ${i <= idx ? 'font-semibold text-gray-800' : 'text-gray-400'}`}>{s.label}</span>
//           </div>
//           {i < STEPS.length - 1 && <div className={`mt-4 h-0.5 flex-1 ${i < idx ? 'bg-emerald-500' : 'bg-gray-200'}`} />}
//         </div>
//       ))}
//     </div>
//   );
// }

// function CodeCard({ order }) {
//   const so = order.sellerOrders?.[0];
//   const isDelivery = order.fulfillmentType === 'delivery';
//   const code = isDelivery ? order.deliveryCode || so?.delivery?.deliveryCode : order.pickupCode || so?.pickup?.code;
//   const verified = isDelivery ? so?.delivery?.isCodeVerified : so?.pickup?.isCodeVerified;
//   if (!code || order.status === 'cancelled' || order.paymentStatus !== 'paid') return null;

//   return (
//     <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 p-5 text-white shadow-lg">
//       <p className="text-sm opacity-90">{isDelivery ? 'Delivery code' : 'Pickup code'}</p>
//       <div className="mt-1 flex items-center justify-between">
//         <span className="text-4xl font-extrabold tracking-[0.4em]">{code}</span>
//         <button
//           onClick={() => { navigator.clipboard?.writeText(code); toast.success('Code copied'); }}
//           className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30"
//         >Copy</button>
//       </div>
//       <p className="mt-3 text-xs opacity-90">
//         {verified
//           ? '✓ Code confirmed — this order is complete.'
//           : isDelivery
//             ? 'Give this code to the rider ONLY when you have received your items.'
//             : 'Show this code to the seller when you collect your items. Do not share it before.'}
//       </p>
//     </div>
//   );
// }

// export default function MyOrders() {
//   const [orders, setOrders] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [tab, setTab] = useState('active');
//   const [openId, setOpenId] = useState(null);
//   const [detail, setDetail] = useState(null);
//   const [refreshing, setRefreshing] = useState(false);


//   const load = useCallback(async () => {
//     try {
//       const { data } = await api.get('/student-shop/orders');
//       console.log(data)
//       setOrders(data.data?.orders);
//     } catch (e) {
//       toast.error(e?.response?.data?.message || 'Could not load your orders');
//     } finally {
//       setLoading(false);
//     }
//   }, []);
//   useEffect(() => { load(); }, [load]);

//   const open = async (id) => {
//     setOpenId(id);
//     setDetail(orders.find((o) => o._id === id));
//     refresh(id, true);
//   };
//   const refresh = async (id = openId, silent = false) => {
//     setRefreshing(true);
//     try {
//       const { data } = await api.get(`/student-shop/orders/${id}`, { params: { refresh: 1 } });
//       setDetail(data.order);
//       setOrders((list) => list.map((o) => (o._id === id ? data.order : o)));
//       if (!silent) toast.success('Order updated');
//     } catch (e) {
//       if (!silent) toast.error('Could not refresh right now');
//     } finally {
//       setRefreshing(false);
//     }
//   };

//   const done = (o) => ['delivered', 'cancelled'].includes(o.status);
//   const shown = orders.filter((o) => (tab === 'active' ? !done(o) : done(o)));

//   return (
//     <div className="mx-auto max-w-3xl space-y-5 p-4">
//       <div>
//         <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
//         <p className="text-sm text-gray-500">Track what you bought from Estores with your student discount.</p>
//       </div>

//       <div className="inline-flex rounded-xl bg-gray-100 p-1">
//         {['active', 'history'].map((t) => (
//           <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-5 py-1.5 text-sm font-medium capitalize ${tab === t ? 'bg-white shadow' : 'text-gray-500'}`}>{t}</button>
//         ))}
//       </div>

//       {loading && [1, 2].map((k) => <div key={k} className="h-28 animate-pulse rounded-2xl bg-gray-100" />)}
//       {!loading && shown.length === 0 && (
//         <div className="rounded-2xl border border-dashed p-10 text-center text-gray-400">
//           {tab === 'active' ? 'No active orders right now.' : 'No past orders yet.'}
//         </div>
//       )}

//       {shown.map((o) => {
//         const so = o.sellerOrders?.[0];
//         return (
//           <button key={o._id} onClick={() => open(o._id)} className="w-full rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:shadow-md">
//             <div className="flex items-center justify-between">
//               <div>
//                 <p className="font-semibold text-gray-900">{so?.orderNumber || o.reference}</p>
//                 <p className="text-xs text-gray-500">{fdate(o.createdAt)} · {o.fulfillmentType || 'order'}</p>
//               </div>
//               <Badge s={o.status} />
//             </div>
//             <div className="mt-3 flex items-center gap-2">
//               {o.items.slice(0, 4).map((i, k) => (
//                 i.image ? <img key={k} src={i.image} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div key={k} className="h-12 w-12 rounded-lg bg-gray-100" />
//               ))}
//               {o.items.length > 4 && <span className="text-xs text-gray-500">+{o.items.length - 4}</span>}
//               <span className="ml-auto text-lg font-bold">{naira(o.pricing?.total)}</span>
//             </div>
//           </button>
//         );
//       })}

//       {openId && detail && (
//         <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setOpenId(null)}>
//           <div className="max-h-[92vh] w-full max-w-xl space-y-5 overflow-y-auto rounded-t-3xl bg-white p-5 md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
//             <div className="flex items-start justify-between">
//               <div>
//                 <h2 className="text-lg font-bold">{detail.sellerOrders?.[0]?.orderNumber || detail.reference}</h2>
//                 <p className="text-xs text-gray-500">Placed {fdate(detail.createdAt)}</p>
//               </div>
//               <div className="flex items-center gap-2">
//                 <Badge s={detail.status} />
//                 <button onClick={() => setOpenId(null)} className="rounded-full p-2 hover:bg-gray-100">✕</button>
//               </div>
//             </div>

//             <Progress status={detail.status} />
//             {detail.status === 'cancelled' && (
//               <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
//                 Cancelled{detail.sellerOrders?.[0]?.cancellationReason ? `: ${detail.sellerOrders[0].cancellationReason}` : '.'}
//                 {detail.sellerOrders?.[0]?.refundStatus === 'pending' && ' Your refund is being processed.'}
//                 {detail.needsRefund && ' Our team is following up on your refund.'}
//               </div>
//             )}

//             <CodeCard order={detail} />

//             {detail.sellerOrders?.[0]?.estimatedPrepMinutes && detail.status === 'processing' && (
//               <p className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700">
//                 Seller estimates ~{detail.sellerOrders[0].estimatedPrepMinutes} min to prepare.
//                 {detail.sellerOrders[0].sellerNote ? ` “${detail.sellerOrders[0].sellerNote}”` : ''}
//               </p>
//             )}

//             <section className="rounded-2xl border p-4">
//               <h3 className="mb-2 text-sm font-semibold">Items</h3>
//               <ul className="divide-y">
//                 {detail.items.map((i, k) => (
//                   <li key={k} className="flex items-center gap-3 py-2 text-sm">
//                     {i.image && <img src={i.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}
//                     <div className="flex-1">
//                       <p className="font-medium">{i.name}</p>
//                       <p className="text-xs text-gray-500">{i.sellerName} · Qty {i.quantity}</p>
//                       <p className="text-xs">
//                         {i.originalPrice > i.price && <s className="mr-1 text-gray-400">{naira(i.originalPrice)}</s>}
//                         {naira(i.price)}
//                         {i.discountPercent > 0 && <span className="ml-1 text-emerald-600">−{i.discountPercent}%</span>}
//                       </p>
//                     </div>
//                     <p className="font-semibold">{naira(i.subtotal)}</p>
//                   </li>
//                 ))}
//               </ul>
//               <div className="mt-3 space-y-1 border-t pt-3 text-sm">
//                 <R l="Items" v={naira(detail.pricing?.itemsTotal ?? detail.items.reduce((s, i) => s + (i.subtotal || 0), 0))} />
//                 {detail.transportFee > 0 && <R l="Delivery fee" v={naira(detail.transportFee)} />}
//                 {detail.pricing?.discount > 0 && <R l="You saved" v={naira(detail.pricing.discount)} tone="text-emerald-600" />}
//                 <R l="Total paid" v={naira(detail.pricing?.total)} bold />
//               </div>
//             </section>

//             <section className="rounded-2xl border p-4 text-sm">
//               <h3 className="mb-2 font-semibold capitalize">{detail.fulfillmentType}</h3>
//               {detail.fulfillmentType === 'delivery' ? (
//                 <>
//                   <p>{[detail.delivery?.address, detail.delivery?.city, detail.delivery?.state].filter(Boolean).join(', ')}</p>
//                   {detail.sellerOrders?.[0]?.delivery?.assignedRider && (
//                     <p className="mt-1 text-gray-600">Rider: {detail.sellerOrders[0].delivery.assignedRider.name} · {detail.sellerOrders[0].delivery.assignedRider.phone}</p>
//                   )}
//                 </>
//               ) : <p className="text-gray-600">Collect from {detail.sellerOrders?.[0]?.sellerName || 'the seller'}.</p>}
//             </section>

//             <div className="flex items-center justify-between text-xs text-gray-400">
//               <span>Last updated {fdate(detail.lastSyncedAt)}</span>
//               <button onClick={() => refresh()} disabled={refreshing} className="rounded-lg border px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
//                 {refreshing ? 'Refreshing…' : 'Refresh status'}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// const R = ({ l, v, bold, tone }) => (
//   <div className={`flex justify-between ${bold ? 'text-base font-bold' : 'text-gray-600'} ${tone || ''}`}><span>{l}</span><span>{v}</span></div>
// );



// estudent/client/.../MyOrders.jsx
import { useCallback, useEffect, useState } from 'react';
import api from '../../api/client';
import { toast } from 'sonner';

const STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Preparing' },
  { key: 'shipped', label: 'On the way' },
  { key: 'delivered', label: 'Delivered' },
];
const TONE = {
  awaiting_payment: 'bg-gray-100 text-gray-600',
  placed: 'bg-amber-100 text-amber-700',
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-blue-100 text-blue-700',
  processing: 'bg-indigo-100 text-indigo-700',
  shipped: 'bg-purple-100 text-purple-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};
const LABEL = { awaiting_payment: 'Awaiting payment', processing: 'Preparing', shipped: 'On the way' };
const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const fdate = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const statusText = (s = '') => LABEL[s] || s.charAt(0).toUpperCase() + s.slice(1);
const unwrap = (r) => r.data?.data ?? r.data; // sendSuccess wraps the payload in { data }

const Badge = ({ s }) => (
  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE[s] || TONE.pending}`}>{statusText(s)}</span>
);

function Progress({ status }) {
  if (status === 'cancelled') return null;
  const idx = status === 'pending' || status === 'placed' || status === 'awaiting_payment' ? -1 : STEPS.findIndex((s) => s.key === status);
  return (
    <div className="flex items-start">
      {STEPS.map((s, i) => (
        <div key={s.key} className="flex flex-1 items-start last:flex-none">
          <div className="flex w-14 flex-col items-center text-center">
            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${i <= idx ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow' : 'bg-gray-200 text-gray-400'}`}>
              {i <= idx ? '✓' : i + 1}
            </div>
            <span className={`mt-1 text-[11px] ${i <= idx ? 'font-semibold text-gray-800' : 'text-gray-400'}`}>{s.label}</span>
          </div>
          {i < STEPS.length - 1 && <div className={`mt-4 h-0.5 flex-1 ${i < idx ? 'bg-emerald-500' : 'bg-gray-200'}`} />}
        </div>
      ))}
    </div>
  );
}

function CodeCard({ order }) {
  const so = order.sellerOrders?.[0];
  const isDelivery = order.fulfillmentType === 'delivery';
  const code = isDelivery ? order.deliveryCode || so?.delivery?.deliveryCode : order.pickupCode || so?.pickup?.code;
  const verified = isDelivery ? so?.delivery?.isCodeVerified : so?.pickup?.isCodeVerified;
  if (!code || order.status === 'cancelled' || order.paymentStatus !== 'paid') return null;

  return (
    <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 p-5 text-white shadow-lg">
      <p className="text-sm opacity-90">{isDelivery ? 'Delivery code' : 'Pickup code'}</p>
      <div className="mt-1 flex items-center justify-between">
        <span className="text-4xl font-extrabold tracking-[0.4em]">{code}</span>
        <button
          onClick={() => { navigator.clipboard?.writeText(code); toast.success('Code copied'); }}
          className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30"
        >Copy</button>
      </div>
      <p className="mt-3 text-xs opacity-90">
        {verified
          ? '✓ Code confirmed — this order is complete.'
          : isDelivery
            ? 'Give this code to the rider ONLY when you have received your items.'
            : 'Show this code to the seller when you collect your items. Do not share it before.'}
      </p>
    </div>
  );
}

const Section = ({ title, children }) => (
  <section className="rounded-2xl border p-4 text-sm">
    <h3 className="mb-2 font-semibold">{title}</h3>
    {children}
  </section>
);
const R = ({ l, v, bold, tone }) => (
  <div className={`flex justify-between gap-4 ${bold ? 'text-base font-bold' : 'text-gray-600'} ${tone || ''}`}>
    <span>{l}</span><span className="text-right">{v}</span>
  </div>
);

function Detail({ d, refreshing, onRefresh, onClose }) {
  const so = d.sellerOrders?.[0];
  const isDelivery = d.fulfillmentType === 'delivery';
  const itemsTotal = d.pricing?.itemsTotal ?? d.items.reduce((s, i) => s + (i.subtotal || 0), 0);

  const events = [
    { l: 'Order placed', t: d.createdAt },
    { l: 'Payment confirmed', t: d.paidAt },
    ...(d.sellerOrders || []).filter((s) => s.acceptedAt).map((s) => ({ l: `Accepted by ${s.sellerName || 'seller'}`, t: s.acceptedAt })),
    ...(d.sellerOrders || []).filter((s) => s.cancelledAt).map((s) => ({ l: `Cancelled by ${s.cancelledByRole || 'seller'}`, t: s.cancelledAt })),
  ].filter((e) => e.t);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold">{so?.orderNumber || d.reference}</h2>
            <p className="text-xs text-gray-500">Placed {fdate(d.createdAt)}</p>
            <p className="break-all text-[11px] text-gray-400">Ref: {d.reference}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge s={d.status} />
            <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100">✕</button>
          </div>
        </div>

        <Progress status={d.status} />
        {d.status === 'cancelled' && (
          <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            Cancelled{so?.cancellationReason ? `: ${so.cancellationReason}` : '.'}
            {so?.refundStatus === 'pending' && ' Your refund is being processed.'}
            {d.needsRefund && ' Our team is following up on your refund.'}
          </div>
        )}

        <CodeCard order={d} />

        {so?.estimatedPrepMinutes && d.status === 'processing' && (
          <p className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700">
            Seller estimates ~{so.estimatedPrepMinutes} min to prepare.
            {so.sellerNote ? ` “${so.sellerNote}”` : ''}
          </p>
        )}

        <Section title={`Items (${d.items.length})`}>
          <ul className="divide-y">
            {d.items.map((i, k) => (
              <li key={k} className="flex items-center gap-3 py-2">
                {i.image && <img src={i.image} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                <div className="flex-1">
                  <p className="font-medium">{i.name}</p>
                  <p className="text-xs text-gray-500">{i.sellerName} · Qty {i.quantity}</p>
                  <p className="text-xs">
                    {i.originalPrice > i.price && <s className="mr-1 text-gray-400">{naira(i.originalPrice)}</s>}
                    {naira(i.price)} each
                    {i.discountPercent > 0 && <span className="ml-1 text-emerald-600">−{i.discountPercent}% student</span>}
                  </p>
                </div>
                <p className="font-semibold">{naira(i.subtotal)}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Price summary">
          <div className="space-y-1">
            {d.pricing?.originalTotal > 0 && <R l="Original price" v={naira(d.pricing.originalTotal)} />}
            {d.pricing?.discount > 0 && <R l="Student discount" v={`−${naira(d.pricing.discount)}`} tone="text-emerald-600" />}
            <R l="Items total" v={naira(itemsTotal)} />
            {d.transportFee > 0 && <R l="Delivery fee" v={naira(d.transportFee)} />}
            <div className="border-t pt-2"><R l="Total" v={naira(d.pricing?.total)} bold /></div>
          </div>
        </Section>

        <Section title={isDelivery ? 'Delivery details' : 'Pickup details'}>
          <div className="space-y-1">
            {isDelivery ? (
              <>
                <R l="Recipient" v={d.delivery?.fullName || so?.delivery?.recipientName || '—'} />
                <R l="Phone" v={d.delivery?.phone || so?.delivery?.recipientPhone || '—'} />
                {d.delivery?.email && <R l="Email" v={d.delivery.email} />}
                <R l="Address" v={[d.delivery?.address, d.delivery?.city, d.delivery?.state].filter(Boolean).join(', ') || '—'} />
                {d.delivery?.note && <R l="Note" v={d.delivery.note} />}
                {so?.delivery?.assignedRider && (
                  <R l="Rider" v={`${so.delivery.assignedRider.name} · ${so.delivery.assignedRider.phone}`} />
                )}
                {so?.delivery?.agreedDeliveryFee > 0 && <R l="Agreed rider fee" v={naira(so.delivery.agreedDeliveryFee)} />}
              </>
            ) : (
              <>
                <R l="Collect from" v={so?.sellerName || 'the seller'} />
                <R l="Picked up by" v={so?.pickup?.pickedUpBy === 'agent' ? `Agent — ${so.pickup.agentName || ''} ${so.pickup.agentPhone || ''}` : 'You'} />
              </>
            )}
          </div>
        </Section>

        {(d.sellerOrders || []).map((s) => {
          const verified = isDelivery ? s.delivery?.isCodeVerified : s.pickup?.isCodeVerified;
          return (
            <Section key={s.estoresOrderId} title={`Seller order · ${s.sellerName || 'Seller'}`}>
              <div className="space-y-1">
                <R l="Order no." v={s.orderNumber || '—'} />
                <R l="Status" v={<Badge s={s.status} />} />
                {s.estimatedPrepMinutes && <R l="Prep time" v={`~${s.estimatedPrepMinutes} min`} />}
                {s.sellerNote && <R l="Seller note" v={s.sellerNote} />}
                <R l={isDelivery ? 'Delivery code' : 'Pickup code'} v={verified ? '✓ Confirmed' : 'Not yet confirmed'} tone={verified ? 'text-emerald-600' : ''} />
                {s.refundStatus && s.refundStatus !== 'none' && <R l="Refund" v={statusText(s.refundStatus)} />}
              </div>
            </Section>
          );
        })}

        <Section title="Payment">
          <div className="space-y-1">
            <R l="Method" v={d.paymentMethod === 'on_delivery' ? 'Pay on delivery' : 'Paid online (card/transfer)'} />
            <R l="Status" v={statusText(d.paymentStatus)} />
            {d.paidAt && <R l="Paid on" v={fdate(d.paidAt)} />}
            <R l="Currency" v={d.currency || 'NGN'} />
          </div>
        </Section>

        {events.length > 0 && (
          <Section title="Activity">
            <ul className="space-y-2">
              {events.map((e, k) => (
                <li key={k} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="flex-1">{e.l}</span>
                  <span className="text-xs text-gray-400">{fdate(e.t)}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Last updated {fdate(d.lastSyncedAt)}</span>
          <button onClick={onRefresh} disabled={refreshing} className="rounded-lg border px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
            {refreshing ? 'Refreshing…' : 'Refresh status'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');
  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const body = unwrap(await api.get('/student-shop/orders'));
      setOrders(body.orders ?? []);
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not load your orders');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const refresh = async (id, silent = false) => {
    setRefreshing(true);
    try {
      const { order } = unwrap(await api.get(`/student-shop/orders/${id}`, { params: { refresh: 1 } }));
      if (order) {
        setDetail(order);
        setOrders((list) => list.map((o) => (o.id === id ? order : o)));
      }
      if (!silent) toast.success('Order updated');
    } catch {
      if (!silent) toast.error('Could not refresh right now');
    } finally {
      setRefreshing(false);
    }
  };

  const open = (order) => {
    setOpenId(order.id);
    setDetail(order); // show what we have instantly, then refresh in the background
    refresh(order.id, true);
  };

  const done = (o) => ['delivered', 'cancelled'].includes(o.status);
  const shown = orders.filter((o) => (tab === 'active' ? !done(o) : done(o)));

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
        <p className="text-sm text-gray-500">Track what you bought from Estores with your student discount.</p>
      </div>

      <div className="inline-flex rounded-xl bg-gray-100 p-1">
        {['active', 'history'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-5 py-1.5 text-sm font-medium capitalize ${tab === t ? 'bg-white shadow' : 'text-gray-500'}`}>{t}</button>
        ))}
      </div>

      {loading && [1, 2].map((k) => <div key={k} className="h-28 animate-pulse rounded-2xl bg-gray-100" />)}
      {!loading && shown.length === 0 && (
        <div className="rounded-2xl border border-dashed p-10 text-center text-gray-400">
          {tab === 'active' ? 'No active orders right now.' : 'No past orders yet.'}
        </div>
      )}

      {shown.map((o) => {
        const so = o.sellerOrders?.[0];
        return (
          <button key={o.id} onClick={() => open(o)} className="w-full rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">{so?.orderNumber || o.reference}</p>
                <p className="text-xs text-gray-500">{fdate(o.createdAt)} · {o.fulfillmentType || 'order'}</p>
              </div>
              <Badge s={o.status} />
            </div>
            <div className="mt-3 flex items-center gap-2">
              {(o.items || []).slice(0, 4).map((i, k) => (
                i.image ? <img key={k} src={i.image} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div key={k} className="h-12 w-12 rounded-lg bg-gray-100" />
              ))}
              {(o.items || []).length > 4 && <span className="text-xs text-gray-500">+{o.items.length - 4}</span>}
              <span className="ml-auto text-lg font-bold">{naira(o.pricing?.total)}</span>
            </div>
          </button>
        );
      })}

      {openId && detail && (
        <Detail d={detail} refreshing={refreshing} onRefresh={() => refresh(openId)} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}