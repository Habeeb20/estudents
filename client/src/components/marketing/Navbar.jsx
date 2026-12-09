import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Logo from '../ui/Logo.jsx';

const links = [
  { to: '/jobs', label: 'Student jobs' },
  { to: '/accommodation', label: 'Accommodation' },
  { to: '/loans', label: 'Loans' },
  { to: { pathname: '/', hash: '#how-it-works' }, label: 'How it works' },
  { to: { pathname: '/', hash: '#benefits' }, label: 'Benefits' },
];

export default function Navbar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  // Transparent over the dark hero, solid everywhere else.
  const overHero = pathname === '/' && !scrolled && !open;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${overHero ? 'bg-transparent' : 'border-b border-slate-200/70 bg-white/90 shadow-sm backdrop-blur'}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-6">
        <Link to="/" aria-label="Home"><Logo light={overHero} /></Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map(({ to, label }) => (
            <NavLink key={label} to={to} className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${overHero ? 'text-brand-100 hover:bg-white/10 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Link to="/dashboard" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700">Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${overHero ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'}`}>Sign in</Link>
              <Link to="/register" className="rounded-xl bg-accent-500 px-5 py-2.5 text-sm font-bold text-slate-900 transition hover:bg-accent-400">Get started</Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((o) => !o)}
          className={`grid size-10 place-items-center rounded-xl md:hidden ${overHero ? 'text-white ring-1 ring-white/25' : 'text-slate-700 ring-1 ring-slate-200'}`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white px-5 pb-5 pt-3 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {links.map(({ to, label }) => (
              <Link key={label} to={to} className="rounded-xl px-3 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50">{label}</Link>
            ))}
          </nav>
          <div className="mt-3 grid gap-2">
            {user ? (
              <Link to="/dashboard" className="rounded-xl bg-brand-600 px-5 py-3 text-center font-bold text-white">Dashboard</Link>
            ) : (
              <>
                <Link to="/register" className="rounded-xl bg-accent-500 px-5 py-3 text-center font-bold text-slate-900">Get started</Link>
                <Link to="/login" className="rounded-xl px-5 py-3 text-center font-semibold text-slate-700 ring-1 ring-slate-200">Sign in</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
