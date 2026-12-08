import mongoose from 'mongoose';
import StudentOrder from '../models/StudentOrder.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { estoresCheckout, estoresStatus, estoresVerify } from '../services/estoresClient.js';
import { getCardEligibility } from '../services/studentCard.service.js';

const PHONE_RE = /^(\+234|234|0)[789][01]\d{8}$/;
const STALE_AFTER_MS = 60 * 1000;
const UNPAID_SYNC_WINDOW_MS = 24 * 60 * 60 * 1000;
const round2 = (value) => Math.round(value * 100) / 100;

/* ---------- helpers ---------- */

const STATUS_STEPS = ['placed', 'confirmed', 'processing', 'shipped', 'delivered'];
const ESTORES_TO_STEP = { pending: 'placed', confirmed: 'confirmed', processing: 'processing', shipped: 'shipped', delivered: 'delivered' };

// The overall status follows the least-advanced seller order that is still active.
function deriveStatus(paymentStatus, sellerOrders) {
  if (paymentStatus !== 'paid') return 'awaiting_payment';
  const active = sellerOrders.filter((order) => order.status !== 'cancelled');
  if (active.length === 0) return 'cancelled';
  return active
    .map((order) => ESTORES_TO_STEP[order.status] || 'placed')
    .sort((a, b) => STATUS_STEPS.indexOf(a) - STATUS_STEPS.indexOf(b))[0];
}

const toSellerOrders = (orders = []) =>
  orders.map((order) => ({
    estoresOrderId: order.id,
    orderNumber: order.orderNumber,
    sellerId: order.seller?.id,
    sellerName: order.seller?.name,
    status: order.status,
    paymentStatus: order.paymentStatus,
    deliveryCode: order.deliveryCode,
    totalAmount: order.totalAmount,
  }));

function applyEstoresState(order, { paymentStatus, needsRefund, orders }) {
  order.sellerOrders = toSellerOrders(orders);
  if (paymentStatus === 'paid' && order.paymentStatus !== 'paid') {
    order.paymentStatus = 'paid';
    order.paidAt = new Date();
  }
  order.needsRefund = Boolean(needsRefund);
  order.status = deriveStatus(order.paymentStatus, order.sellerOrders);
  order.lastSyncedAt = new Date();
}

async function refreshIfStale(order) {
  if (['delivered', 'cancelled'].includes(order.status)) return;
  if (order.lastSyncedAt && Date.now() - order.lastSyncedAt.getTime() < STALE_AFTER_MS) return;
  if (order.paymentStatus !== 'paid' && Date.now() - order.createdAt.getTime() > UNPAID_SYNC_WINDOW_MS) return;

  try {
    applyEstoresState(order, await estoresStatus(order.reference));
    await order.save();
  } catch (err) {
    console.error('[student-shop] sync failed for', order.reference, err.message); // keep serving the stored copy
  }
}

const present = (order) => {
  const { _id, user, studentCard, cardNumber, __v, ...rest } = order.toObject();
  return { id: String(_id), ...rest };
};

function parseCheckoutBody(body = {}) {
  const { items, delivery = {} } = body;

  if (!Array.isArray(items) || items.length === 0 || items.length > 30) throw new ApiError(400, 'Your cart is empty');

  const cleanItems = items.map((item) => {
    const quantity = Number(item.quantity);
    if (!mongoose.isValidObjectId(item.productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new ApiError(400, 'One of the cart items is invalid');
    }
    return { productId: String(item.productId), quantity };
  });

  const clean = {
    fullName: String(delivery.fullName || '').trim(),
    phone: String(delivery.phone || '').trim(),
    email: String(delivery.email || '').trim(),
    address: String(delivery.address || '').trim(),
    city: String(delivery.city || '').trim(),
    state: String(delivery.state || '').trim(),
    note: String(delivery.note || '').trim().slice(0, 300),
  };

  if (
    clean.fullName.length < 3 ||
    !PHONE_RE.test(clean.phone.replace(/[\s-]/g, '')) ||
    clean.address.length < 6 ||
    !clean.city ||
    !clean.state
  ) {
    throw new ApiError(400, 'Please complete your delivery details');
  }

  return { items: cleanItems, delivery: clean };
}

/* ---------- handlers ---------- */

// GET /student-shop/eligibility
export const getEligibility = asyncHandler(async (req, res) => {
  const { eligible, code, message, card } = await getCardEligibility(req.user._id);
  sendSuccess(res, { eligible, code, message, expiresAt: card?.expiresAt ?? null });
});

// POST /student-shop/checkout  → creates the Estores orders and starts the Paystack payment
export const startCheckout = asyncHandler(async (req, res) => {
  const eligibility = await getCardEligibility(req.user._id);
  if (!eligibility.eligible) {
    return res.status(403).json({ success: false, code: eligibility.code, message: eligibility.message });
  }

  const { items, delivery } = parseCheckoutBody(req.body);
  const user = await User.findById(req.user._id);
  const { card } = eligibility;

  const estores = await estoresCheckout({
    student: {
      id: String(user._id),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      cardNumber: card.cardNumber,
      institution: card.holder?.institution || user.institution,
      matricNumber: card.holder?.matricNumber || user.matricNumber,
    },
    items,
    delivery,
  });

  const orderItems = estores.orders.flatMap((order) =>
    order.items.map((item) => ({
      productId: item.productId,
      estoresOrderId: order.id,
      name: item.name,
      image: item.image,
      sellerName: order.seller?.name,
      originalPrice: item.originalPrice,
      discountPercent: item.discountPercent,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.subtotal,
    })),
  );
  const originalTotal = round2(orderItems.reduce((sum, item) => sum + item.originalPrice * item.quantity, 0));

  const studentOrder = await StudentOrder.create({
    user: user._id,
    studentCard: card._id,
    cardNumber: card.cardNumber,
    reference: estores.reference,
    items: orderItems,
    sellerOrders: toSellerOrders(estores.orders),
    delivery,
    pricing: { originalTotal, discount: round2(originalTotal - estores.amount), total: estores.amount },
    currency: estores.currency || 'NGN',
    lastSyncedAt: new Date(),
  });

  sendSuccess(
    res,
    { reference: estores.reference, accessCode: estores.accessCode, amount: estores.amount, order: present(studentOrder) },
    'Checkout started',
  );
});

// POST /student-shop/checkout/verify  → called right after Paystack reports success
export const verifyCheckout = asyncHandler(async (req, res) => {
  const reference = String(req.body?.reference || '').trim();
  const order = await StudentOrder.findOne({ reference, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');

  if (order.paymentStatus !== 'paid') {
    applyEstoresState(order, await estoresVerify(reference));
    await order.save();
  }

  sendSuccess(
    res,
    { order: present(order) },
    order.paymentStatus === 'paid' ? 'Payment confirmed' : 'Payment is still being confirmed',
  );
});

// GET /student-shop/orders
export const listOrders = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 30);

  const [orders, total] = await Promise.all([
    StudentOrder.find({ user: req.user._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    StudentOrder.countDocuments({ user: req.user._id }),
  ]);

  await Promise.allSettled(orders.map(refreshIfStale));
  sendSuccess(res, { orders: orders.map(present), page, pages: Math.ceil(total / limit), total });
});

// GET /student-shop/orders/:id
export const getOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Order not found');
  const order = await StudentOrder.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');

  await refreshIfStale(order);
  sendSuccess(res, { order: present(order) });
});