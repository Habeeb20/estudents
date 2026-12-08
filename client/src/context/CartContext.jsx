import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchEligibility } from '../api/studentShop.js';
import { useAuth } from './AuthContext.jsx';

const STORAGE_KEY = 'student-shop-cart-v1';
const CartContext = createContext(null);

const NO_ACCESS = { loading: false, eligible: false, code: null, message: '', expiresAt: null };

const load = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

const snapshot = (deal) => ({
  id: deal.id,
  name: deal.name,
  image: deal.images?.[0] ?? '',
  price: deal.price,
  salePrice: deal.salePrice,
  percent: deal.percent,
  stock: deal.stock,
  seller: deal.seller,
});

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? user?._id ?? null;

  const [items, setItems] = useState(load);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [eligibility, setEligibility] = useState({ ...NO_ACCESS, loading: true });

  const refreshEligibility = useCallback(async () => {
    if (!userId) {
      setEligibility(NO_ACCESS);
      return;
    }
    setEligibility((prev) => ({ ...prev, loading: true }));
    try {
      const result = await fetchEligibility();
      setEligibility({ ...NO_ACCESS, ...result, loading: false });
    } catch {
      setEligibility({
        ...NO_ACCESS,
        code: 'CHECK_FAILED',
        message: 'We couldn’t check your student card right now. Please try again.',
      });
    }
  }, [userId]);

  useEffect(() => {
    refreshEligibility();
  }, [refreshEligibility]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable, cart still works for this session */
    }
  }, [items]);

  const addItem = useCallback((deal, quantity = 1) => {
    setItems((prev) => {
      const max = Math.max(deal.stock || 1, 1);
      const existing = prev.find((item) => item.id === deal.id);
      if (existing) {
        return prev.map((item) =>
          item.id === deal.id
            ? { ...item, ...snapshot(deal), quantity: Math.min(item.quantity + quantity, max) }
            : item,
        );
      }
      return [...prev, { ...snapshot(deal), quantity: Math.min(quantity, max) }];
    });
  }, []);

  const setQuantity = useCallback((id, quantity) => {
    setItems((prev) =>
      quantity < 1
        ? prev.filter((item) => item.id !== id)
        : prev.map((item) => (item.id === id ? { ...item, quantity: Math.min(quantity, item.stock || 1) } : item)),
    );
  }, []);

  const removeItem = useCallback((id) => setItems((prev) => prev.filter((item) => item.id !== id)), []);
  const clearCart = useCallback(() => setItems([]), []);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const openCheckout = useCallback(() => {
    setCartOpen(false);
    setCheckoutOpen(true);
  }, []);
  const closeCheckout = useCallback(() => setCheckoutOpen(false), []);

  const totals = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const originalTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = items.reduce((sum, item) => sum + item.salePrice * item.quantity, 0);
    return { count, originalTotal, total, savings: originalTotal - total };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      ...totals,
      eligibility,
      refreshEligibility,
      addItem,
      setQuantity,
      removeItem,
      clearCart,
      cartOpen,
      openCart,
      closeCart,
      checkoutOpen,
      openCheckout,
      closeCheckout,
    }),
    [items, totals, eligibility, refreshEligibility, addItem, setQuantity, removeItem, clearCart, cartOpen, openCart, closeCart, checkoutOpen, openCheckout, closeCheckout],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};