import crypto from 'crypto';

const TOKEN_TTL_MS = 55 * 60 * 1000; // the JWT lasts 60 minutes, so reuse it for 55

export class VerifyngError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const config = () => ({
  baseUrl: (process.env.VERIFYNG_BASE_URL || 'https://api.verifyn.ng/api/v1').replace(/\/$/, ''),
  clientKey: process.env.VERIFYNG_CLIENT_KEY || '',
  apiSecret: process.env.VERIFYNG_API_SECRET || '',
});

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/** client_key|timestamp|METHOD|/full/path|sha256(body), signed with HMAC-SHA256 */
function signedHeaders({ baseUrl, clientKey, apiSecret }, method, path, body) {
  const timestamp = Math.floor(Date.now() / 1000);
  const fullPath = new URL(`${baseUrl}${path}`).pathname; // includes /api/v1
  const signingString = [clientKey, timestamp, method.toUpperCase(), fullPath, sha256(body)].join('|');

  return {
    'X-Client-Key': clientKey,
    'X-Timestamp': String(timestamp),
    'X-Signature': crypto.createHmac('sha256', apiSecret).update(signingString).digest('hex'),
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function request(method, path, payload, token) {
  const settings = config();
  const body = payload === undefined ? '' : JSON.stringify(payload); // hashed and sent as the exact same string
  const headers = signedHeaders(settings, method, path, body);
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${settings.baseUrl}${path}`, {
      method,
      headers,
      body: body || undefined,
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new VerifyngError('CONNECTION_ERROR', 'Could not reach VerifyNG', 502);
  }

  const json = await response.json().catch(() => ({}));
  if (!response.ok || json.success === false) {
    throw new VerifyngError(json.error?.code || 'UNKNOWN', json.error?.message || 'Verification request failed', response.status);
  }
  return json.data;
}

const tokenCache = { value: null, expiresAt: 0, pending: null };

async function getToken(force = false) {
  if (!force && tokenCache.value && Date.now() < tokenCache.expiresAt) return tokenCache.value;

  if (!tokenCache.pending) {
    tokenCache.pending = request('POST', '/auth/token', {})
      .then((data) => {
        tokenCache.value = data.access_token;
        tokenCache.expiresAt = Date.now() + TOKEN_TTL_MS;
        return tokenCache.value;
      })
      .finally(() => {
        tokenCache.pending = null;
      });
  }
  return tokenCache.pending;
}

/** Runs one check through POST /verify. Retries once with a fresh token if the cached one was rejected. */
export async function verifyIdentity({ checkKey, fields, reference }) {
  const payload = { checks: [checkKey], ...fields, reference };
  try {
    return await request('POST', '/verify', payload, await getToken());
  } catch (err) {
    if (err instanceof VerifyngError && err.status === 401) {
      return request('POST', '/verify', payload, await getToken(true));
    }
    throw err;
  }
}