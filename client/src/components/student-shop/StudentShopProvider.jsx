import { CartProvider } from '../../context/CartContext.jsx';
import CartDrawer from './CartDrawer.jsx';
import CheckoutModal from './CheckoutModal.jsx';

/** Wrap your app with this (inside AuthProvider). It mounts the cart drawer and checkout once. */
export default function StudentShopProvider({ children }) {
  return (
    <CartProvider>
      {children}
      <CartDrawer />
      <CheckoutModal />
    </CartProvider>
  );
}