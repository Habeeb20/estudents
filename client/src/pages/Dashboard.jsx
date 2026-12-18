import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgePercent, Banknote, CheckCircle2, CreditCard, GraduationCap, LayoutDashboard, LogOut, Menu, ScanFace, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import StudentDeals from '../components/student-shop/StudentDeals.jsx';
// with the other imports
import { Fingerprint } from 'lucide-react';          // or add Fingerprint to your existing lucide import
import IdentityVerification from './IdentityVerification.jsx';



// Move your old Dashboard page content into ./Overview.jsx (it receives `goTo(tabId)` if you want CTAs).
import Overview from './Overview.jsx';
import Profile from './Profile.jsx';
import Liveness from './Liveness.jsx';
import IdCard from './IdCard.jsx';
import Loans from './Loan.jsx';
import MyOrders from '../components/student-shop/MyOrders.jsx';

// Tabs render as <ActiveView goTo={goTo} />, so this wrapper supplies the dashboard variant.
const StudentDealsTab = () => <StudentDeals variant="dashboard" />;

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, component: Overview },
  { id: 'loans', label: 'Loans', icon: Banknote, component: Loans },
  { id: 'profile', label: 'Profile', icon: User, component: Profile },
  { id: 'liveness', label: 'Face verification', icon: ScanFace, component: Liveness },
  { id: 'id-card', label: 'ID card', icon: CreditCard, component: IdCard },
  { id: 'student-deals', label: 'Student deals', icon: BadgePercent, component: StudentDealsTab },
  { id: 'my-orders', label: 'My Orders', icon: BadgePercent, component: MyOrders },
{ id: 'identity', label: 'Identity', icon: Fingerprint, component: IdentityVerification },
];

const cx = (...c) => c.filter(Boolean).join(' ');

function SidebarContent({ activeId, onNavigate, onClose }) {
  const { user, onboarding, logout } = useAuth();
  const steps = onboarding?.steps ?? [];
  const done = steps.filter((s) => s.done).length;
  const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || 'S';

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5 text-white">
        {/* <Link to="/dashboard?tab=overview" onClick={onNavigate} className="flex items-center gap-2.5 text-white"> */}
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 shadow-lg shadow-indigo-500/30">
            <GraduationCap className="size-5" />
          </span>
          <span className="text-base font-bold tracking-tight">Student Platform</span>
        </Link>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close menu" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden">
            <X className="size-5" />
          </button>
        )}
      </div>

      {steps.length > 0 && (
        <div className="mx-4 mt-2 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-slate-400">Setup progress</span>
            <span className="text-white">{done}/{steps.length}</span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <nav className="mt-6 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Dashboard">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Menu</p>
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = id === activeId;
          return (
            <Link
              key={id}
              to={`/dashboard?tab=${id}`}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                active ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white',
              )}
            >
              {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-indigo-400" />}
              <Icon className={cx('size-[18px] transition-colors', active ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-300')} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl p-2">
          {user?.profilePhoto?.url ? (
            <img src={user.profilePhoto.url} alt="" className="size-10 rounded-full object-cover ring-2 ring-white/10" />
          ) : (
            <span className="grid size-10 place-items-center rounded-full bg-indigo-500/20 text-sm font-semibold text-indigo-200">{initials}</span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.firstName} {user?.lastName}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
          {logout && (
            <button type="button" onClick={logout} aria-label="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
              <LogOut className="size-[18px]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(false);

  const active = TABS.find((t) => t.id === params.get('tab')) ?? TABS[0];
  const ActiveView = active.component;

  // Lock page scroll while the mobile drawer is open; close it with Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
  window.scrollTo({ top: 0 });
}, [active.id]);



  const goTo = (id) => `/dashboard?tab=${id}`;

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent activeId={active.id} />
      </aside>

      {/* Mobile drawer */}
      <div className={cx('fixed inset-0 z-40 lg:hidden', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
        <div className={cx('absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <aside className={cx('absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl transition-transform duration-300 ease-out', open ? 'translate-x-0' : '-translate-x-full')}>
          <SidebarContent activeId={active.id} onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} />
        </aside>
      </div>

      <div className="lg:pl-64">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="-ml-2 rounded-lg p-2 text-slate-700 hover:bg-slate-100">
            <Menu className="size-6" />
          </button>
          <span className="flex items-center gap-2 text-sm font-semibold">
            <active.icon className="size-4 text-indigo-600" />
            {active.label}
          </span>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <ActiveView goTo={goTo} />
        </main>
      </div>
    </div>
  );
}