

import api  from './client.js'; // same axios instance your services.js uses; adjust if it's exported differently
import { toDeal } from '../components/student-shop/utils.js';

const ESTORES_API = import.meta.env.VITE_ESTORES_API_URL || 'https://api.estores.ng';

const unwrap = (response) => response.data?.data ?? response.data;

/** Public Estores catalogue, reduced to products that carry a student discount. */
export async function fetchStudentDeals(signal) {
  const response = await fetch(`${ESTORES_API}/api/products/all`, { signal });
  if (!response.ok) throw new Error('Could not load student deals. Please try again.');

  const json = await response.json();
  const products = Array.isArray(json.products) ? json.products : [];

  return products
    .filter(
      (product) =>
        product.studentDiscount === true &&
        Number(product.studentDiscountPercent) > 0 &&
        product.status !== 'draft' &&
        product.status !== 'inactive',
    )
    .map(toDeal);
}

/** { eligible, code, message, expiresAt } for the signed-in student's card. */
export const fetchEligibility = async () => unwrap(await api.get('/student-shop/eligibility'));

/** Creates the Estores orders and starts payment → { reference, accessCode, amount, order } */
export const startCheckout = async ({ items, delivery }) =>
  unwrap(await api.post('/student-shop/checkout', { items, delivery }));

/** Confirms payment after Paystack succeeds → { order } */
export const verifyCheckout = async (reference) => unwrap(await api.post('/student-shop/checkout/verify', { reference }));

export const fetchOrders = async (page = 1) => unwrap(await api.get('/student-shop/orders', { params: { page } }));
export const fetchOrder = async (id) => unwrap(await api.get(`/student-shop/orders/${id}`));