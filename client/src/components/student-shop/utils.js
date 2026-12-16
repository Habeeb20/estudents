export const naira = (value) =>
  `₦${Number(value || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;

export const prettify = (text = '') =>
  String(text)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const discountedPrice = (price, percent) => Math.round(price * (1 - percent / 100) * 100) / 100;

/** What a student who can't shop yet should do next. */
export function eligibilityAction(code) {
  switch (code) {
    case 'NO_CARD':
    case 'CARD_EXPIRED':
      return { label: 'Get my student card', to: '/dashboard?tab=id-card' };
    case 'CARD_INACTIVE':
      return { label: 'Verify my face', to: '/dashboard?tab=liveness' };
    case 'CHECK_FAILED':
      return { label: 'Try again', retry: true };
    default:
      return null;
  }
}

/** Maps an Estores product to only the fields the student shop needs. */
export function toDeal(product) {
  const price = Number(product.price) || 0;
  const percent = Number(product.studentDiscountPercent) || 0;
  const salePrice = discountedPrice(price, percent);

  // Primary image first; skip videos that sometimes end up in the images array.
  const images = [...(product.images || [])]
    .sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)))
    .map((image) => image.url)
    .filter((url) => url && !url.includes('/video/upload/'));

  const seller = product.seller || {};
  const sellerName =
    seller.businessProfile?.businessName?.trim() ||
    [seller.firstName, seller.lastName].filter(Boolean).join(' ') ||
    'Estores seller';

  return {
    id: product._id,
    name: product.name,
    description: product.description,
    category: product.category,
    subCategory: product.subCategory,
    grade: product.grade,
    price,
    percent,
    salePrice,
    savings: Math.round((price - salePrice) * 100) / 100,
    stock: Number(product.stockQuantity) || 0,
    images,
    seller: sellerName,
  };
}





export const storeLocation = (store) => {
  if (!store) return '';
  const parts = [store.businessAddress, store.market, store.lga, store.state].filter(Boolean);
  // drop duplicates, case-insensitive
  return parts.filter((p, i) => parts.findIndex((q) => q.toLowerCase() === p.toLowerCase()) === i).join(', ');
};