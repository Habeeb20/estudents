// estudent/client/.../AdminStudentOrders.jsx
import { useCallback, useEffect, useState } from 'react';
import api from '../../api/client';
import { toast } from 'sonner';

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
const STATUSES = ['awaiting_payment', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const fdate = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const unwrap = (r) => r.data?.data ?? r.data;
const Badge = ({ s }) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${TONE[s] || TONE.pending}`}>{String(s).replace('_', ' ')}</span>;

export default function AdminStudentOrders() {
  const [data, setData] = useState({ orders: [], stats: { total: 0, byStatus: {} }, pagination: { page: 1, pages: 1 } });
  const [f, setF] = useState({ search: '', status: '', paymentStatus: '', needsRefund: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
      setData(unwrap(await api.get('/student-shop/admin/orders', { params })));
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not load orders');
    } finally { setLoading(false); }
  }, [f]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v, page: 1 }));

  const openOrder = async (o) => {
    setSel(o);
    try {
      const data = unwrap(await api.get(`/student-shop/admin/orders/${o.id}`, { params: { refresh: 1 } }));
      setSel(data.order);
    } catch { /* keep list data */ }
  };

  const { stats } = data;
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Student Orders</h1>
        <p className="text-sm text-gray-500">Every Estores purchase made by students, with live status from Estores.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Total orders', stats.total, ''],
          ['In progress', (stats.byStatus.confirmed || 0) + (stats.byStatus.processing || 0) + (stats.byStatus.shipped || 0), 'text-indigo-600'],
          ['Revenue', naira(stats.revenue), 'text-emerald-600'],
          ['Student savings', naira(stats.studentSavings), 'text-purple-600'],
        ].map(([l, v, c]) => (
          <div key={l} className="rounded-xl border bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-gray-500">{l}</p>
            <p className={`mt-1 text-xl font-bold ${c}`}>{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 rounded-xl border bg-white p-4 shadow-sm md:grid-cols-5">
        <input className="rounded-lg border px-3 py-2 text-sm md:col-span-2" placeholder="Search reference, order no., student, card…" value={f.search} onChange={(e) => set('search', e.target.value)} />
        <select className="rounded-lg border px-3 py-2 text-sm" value={f.status} onChange={(e) => set('status', e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="rounded-lg border px-3 py-2 text-sm" value={f.paymentStatus} onChange={(e) => set('paymentStatus', e.target.value)}>
          <option value="">Any payment</option>
          <option value="paid">Paid</option><option value="pending">Pending</option><option value="failed">Failed</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.needsRefund === 'true'} onChange={(e) => set('needsRefund', e.target.checked ? 'true' : '')} /> Needs refund
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Seller</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th></tr>
          </thead>
          <tbody className="divide-y">
            {loading && <tr><td colSpan={7} className="p-8 text-center text-gray-400">Loading…</td></tr>}
            {!loading && data.orders.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">No orders found.</td></tr>}
            {!loading && data.orders.map((o) => (
              <tr key={o.id} onClick={() => openOrder(o)} className="cursor-pointer hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{o.sellerOrders?.[0]?.orderNumber || o.reference.slice(-10)}{o.needsRefund && <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">REFUND</span>}</td>
                <td className="px-4 py-3"><p>{o.user ? `${o.user.firstName} ${o.user.lastName}` : o.delivery?.fullName}</p><p className="text-xs text-gray-500">{o.user?.institution}</p></td>
                <td className="px-4 py-3">{o.sellerOrders?.[0]?.sellerName || '—'}</td>
                <td className="px-4 py-3 capitalize">{o.fulfillmentType || '—'}</td>
                <td className="px-4 py-3 font-semibold">{naira(o.pricing?.total)}</td>
                <td className="px-4 py-3"><Badge s={o.status} /></td>
                <td className="px-4 py-3 text-gray-500">{fdate(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-500">Page {data.pagination.page} of {data.pagination.pages || 1}</span>
        <div className="flex gap-2">
          <button disabled={f.page <= 1} onClick={() => setF((p) => ({ ...p, page: p.page - 1 }))} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">Prev</button>
          <button disabled={f.page >= data.pagination.pages} onClick={() => setF((p) => ({ ...p, page: p.page + 1 }))} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      </div>

      {sel && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSel(null)}>
          <aside className="h-full w-full max-w-lg space-y-4 overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">{sel.sellerOrders?.[0]?.orderNumber || sel.reference}</h2>
                <p className="text-xs text-gray-500">Ref: {sel.reference}</p>
              </div>
              <div className="flex items-center gap-2"><Badge s={sel.status} /><button onClick={() => setSel(null)} className="rounded-full p-2 hover:bg-gray-100">✕</button></div>
            </div>

            <Card t="Student">
              <p>{sel.user ? `${sel.user.firstName} ${sel.user.lastName}` : sel.delivery?.fullName}</p>
              <p className="text-gray-500">{sel.user?.email || sel.delivery?.email} · {sel.user?.phone || sel.delivery?.phone}</p>
              <p className="text-gray-500">{sel.user?.institution} {sel.user?.matricNumber && `· ${sel.user.matricNumber}`}</p>
              <p className="text-gray-500">Card: {sel.cardNumber}</p>
            </Card>

            {sel.sellerOrders?.map((so) => {
              const verified = so.fulfillmentType === 'delivery' ? so.delivery?.isCodeVerified : so.pickup?.isCodeVerified;
              return (
                <Card key={so.estoresOrderId} t={`Estores order · ${so.sellerName || 'Seller'}`}>
                  <div className="flex items-center gap-2"><Badge s={so.status} /><span className="capitalize text-gray-600">{so.paymentMethod} · {so.paymentStatus}</span></div>
                  <p className="mt-2 capitalize">{so.fulfillmentType}{so.fulfillmentType === 'delivery' && `: ${[so.delivery?.address, so.delivery?.city, so.delivery?.state].filter(Boolean).join(', ')}`}</p>
                  {so.delivery?.assignedRider && <p>Rider: {so.delivery.assignedRider.name} ({so.delivery.assignedRider.phone})</p>}
                  <p className={verified ? 'font-semibold text-emerald-600' : 'text-gray-500'}>{verified ? '✓ Code verified, order completed' : 'Code not yet verified'}</p>
                  {so.cancellationReason && <p className="text-red-600">Cancelled by {so.cancelledByRole}: {so.cancellationReason}</p>}
                  {so.refundStatus && so.refundStatus !== 'none' && <p>Refund: {so.refundStatus}</p>}
                  <p className="mt-1 text-xs text-gray-400">Updated on Estores {fdate(so.estoresUpdatedAt)}</p>
                </Card>
              );
            })}

            <Card t="Items">
              {sel.items?.map((i, k) => (
                <div key={k} className="flex justify-between py-1"><span>{i.name} × {i.quantity}{i.discountPercent ? ` (−${i.discountPercent}%)` : ''}</span><span>{naira(i.subtotal)}</span></div>
              ))}
              <div className="mt-2 space-y-1 border-t pt-2">
                <Line l="Original total" v={naira(sel.pricing?.originalTotal)} />
                <Line l="Student discount" v={`−${naira(sel.pricing?.discount)}`} />
                <Line l="Delivery fee" v={naira(sel.transportFee)} />
                <Line l="Total paid" v={naira(sel.pricing?.total)} bold />
              </div>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}

const Card = ({ t, children }) => (
  <section className="rounded-xl border p-4 text-sm"><h3 className="mb-2 font-semibold">{t}</h3>{children}</section>
);
const Line = ({ l, v, bold }) => <div className={`flex justify-between ${bold ? 'font-bold' : 'text-gray-600'}`}><span>{l}</span><span>{v}</span></div>;