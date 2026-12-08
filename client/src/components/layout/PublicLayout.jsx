import { Outlet, useLocation } from 'react-router-dom';
import Footer from '../marketing/Footer.jsx';
import Navbar from '../marketing/Navbar.jsx';

export default function PublicLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className={`flex-1 ${isHome ? '' : 'mx-auto w-full max-w-6xl px-4 pb-16 pt-24 sm:px-6'}`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
