import ApiError from '../utils/ApiError.js';
import axios from 'axios';
import crypto from "crypto"




const BASE = (process.env.ESTORES_API_URL || 'https://api.estores.ng').replace(/\/$/, '');

export const estoresCheckout = async (payload) => {
  const timestamp = Date.now().toString();
  const signature = crypto
    .createHmac("sha256", process.env.ESTORES_PARTNER_SECRET)
    .update(`${timestamp}.${JSON.stringify(payload)}`)
    .digest("hex");

  const { data } = await axios.post(
    `${BASE}/api/orders/partner-checkout`,
   
    payload,
    {
      headers: {
        "x-partner-key": process.env.ESTORES_PARTNER_KEY,
        "x-timestamp": timestamp,
        "x-signature": signature,
      },
    }
  );
  return data;
};


export const estoresVerify = async (reference) => {
  const payload = {};
  const timestamp = Date.now().toString();
  const signature = crypto
    .createHmac("sha256", process.env.ESTORES_PARTNER_SECRET)
    .update(`${timestamp}.${JSON.stringify(payload)}`)
    .digest("hex");

  const { data } = await axios.get(
    `${BASE}/api/orders/partner/verify-payment/${encodeURIComponent(reference)}`,
    payload,
    {
      headers: {
        "x-partner-key": process.env.ESTORES_PARTNER_KEY,
        "x-timestamp": timestamp,
        "x-signature": signature,
      },
    }
  );
  return data;
};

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



export const estoresStatus = (reference) => request(`/api/orders/checkout/status/${encodeURIComponent(reference)}`);






