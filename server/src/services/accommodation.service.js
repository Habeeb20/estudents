import axios from 'axios';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const API_URL = env.epropertyplus?.apiUrl || 'https://api.epropertyplus.ng/api';
const WEB_URL = env.epropertyplus?.webUrl || 'https://epropertyplus.ng';
const TTL_MS = 5 * 60 * 1000;
const MAX_PAGES = 20;

const client = axios.create({ baseURL: API_URL, timeout: 15000 });

const clean = (v) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const cleanList = (v) => (Array.isArray(v) ? v : []).map(clean).filter(Boolean);
const httpsUrl = (v) => (/^https:\/\//i.test(String(v ?? '')) ? String(v) : '');
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

/** Only approved, currently available listings are shown to students. */
const isEligible = (p) => p?.slug && p.status === 'approved' && p.availability_status === 'available';

/**
 * Whitelists fields and strips markup. The owner's email and phone are deliberately
 * NOT passed on: contact happens on ePropertyPlus through `listingUrl`.
 */
const toPublicProperty = (p) => {
  const images = (Array.isArray(p.images) ? p.images : [])
    .map((img) => ({ url: httpsUrl(img?.url), isPrimary: Boolean(img?.is_primary) }))
    .filter((img) => img.url)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));

  const discount = num(p.discount);
  const loc = p.location || {};
  const det = p.details || {};

  return {
    id: p.id,
    slug: p.slug,
    title: clean(p.title),
    description: clean(p.description),
    category: clean(p.category),
    propertyType: clean(p.property_type),
    listingType: clean(p.listing_type),
    purpose: clean(p.purpose),
    verified: p.verification_status === 'verified',
    discount: discount && discount > 0 ? discount : null,
    price: {
      amount: num(p.pricing?.price),
      currency: clean(p.pricing?.currency),
      formatted: clean(p.pricing?.formatted).replace(/\.00$/, ''),
    },
    location: {
      state: clean(loc.state),
      city: clean(loc.city),
      address: clean(loc.address),
      mapUrl: /^https:\/\/www\.google\.com\/maps\//.test(loc.map_url || '') ? loc.map_url : '',
    },
    details: {
      area: num(det.area),
      bedrooms: num(det.bedrooms),
      bathrooms: num(det.bathrooms),
      maxGuests: num(det.max_guests),
      minimumStay: num(det.minimum_stay),
    },
    amenities: cleanList(p.amenities),
    images,
    primaryImage: images[0]?.url || httpsUrl(p.primary_image),
    ownerName: clean(p.owner?.name),
    viewsCount: num(p.views_count) ?? 0,
    likesCount: num(p.likes_count) ?? 0,
    createdAt: p.timestamps?.created_at,
    listingUrl: `${WEB_URL}/properties/${encodeURIComponent(p.slug)}`,
  };
};

// ---- cache (a stale copy is served if the upstream API is briefly unreachable) ----
let cache = { at: 0, properties: [] };
let inflight = null;

const fetchEverything = async () => {
  const collected = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await client.get('/properties/student-deals', { params: { page } });
    collected.push(...(Array.isArray(data?.data?.properties) ? data.data.properties : []));
    const pg = data?.data?.pagination;
    if (!pg || pg.current_page >= pg.last_page) break;
  }
  const seen = new Set();
  const properties = collected
    .filter((p) => {
      if (!isEligible(p) || seen.has(p.slug)) return false;
      seen.add(p.slug);
      return true;
    })
    .map(toPublicProperty)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  cache = { at: Date.now(), properties };
};

const load = async () => {
  if (cache.at && Date.now() - cache.at < TTL_MS) return cache;
  inflight ??= fetchEverything().finally(() => {
    inflight = null;
  });
  try {
    await inflight;
  } catch (err) {
    console.error('ePropertyPlus fetch failed:', err.response?.status ?? '', err.message);
    if (!cache.at) throw new ApiError(502, 'Accommodation is temporarily unavailable. Please try again shortly.');
  }
  return cache;
};

export const searchAccommodation = async ({ q, city, bedrooms, page, limit }) => {
  const { properties: all } = await load();

  let list = all;
  if (city) list = list.filter((p) => p.location.city.toLowerCase() === city.toLowerCase());
  if (bedrooms) list = list.filter((p) => (p.details.bedrooms ?? 0) >= bedrooms);
  if (q) {
    const needle = q.toLowerCase();
    list = list.filter((p) =>
      [p.title, p.location.address, p.location.city, p.location.state, p.propertyType, p.category]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }

  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(page, pages);

  return {
    properties: list.slice((current - 1) * limit, current * limit),
    page: current,
    pages,
    total,
    filters: { cities: [...new Set(all.map((p) => p.location.city).filter(Boolean))].sort() },
  };
};

export const getAccommodation = async (slug) => {
  const { properties } = await load();
  const property = properties.find((p) => p.slug === slug);
  if (!property) throw new ApiError(404, 'This accommodation is no longer available');
  return property;
};