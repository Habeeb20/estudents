import ApiError from '../utils/ApiError.js';

const BASE = (process.env.ESTORES_API_URL || 'https://api.estores.ng').replace(/\/$/, '');

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-partner-key': process.env.ESTORES_PARTNER_KEY || '' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new ApiError(502, 'We couldn’t reach Estores. Please try again in a moment.');
  }

  const json = await response.json().catch(() => ({}));

  if (!response.ok || json.success === false) {
    const upstream = response.status === 401 || response.status === 403 || response.status >= 500;
    if (upstream) console.error('[estores]', response.status, json.message);
    throw new ApiError(
      upstream ? 502 : response.status,
      upstream ? 'Estores is unavailable right now. Please try again.' : json.message || 'Estores rejected this request',
    );
  }
  return json;
}

export const estoresCheckout = (payload) => request('/api/orders/checkout', { method: 'POST', body: payload });
export const estoresVerify = (reference) => request('/api/orders/checkout/verify', { method: 'POST', body: { reference } });
export const estoresStatus = (reference) => request(`/api/orders/checkout/status/${encodeURIComponent(reference)}`);