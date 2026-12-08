// import { CreditCard, LayoutDashboard, LogOut, UserRound } from 'lucide-react';
// import { NavLink, Outlet, useNavigate } from 'react-router-dom';
// import { useAuth } from '../../context/AuthContext.jsx';
// import Logo from '../ui/Logo.jsx';
// import Sidebar from './Sidebar.jsx';
// import { navItems } from '../../navigation.jsx';
// import { useEffect, useState } from 'react';
// import { Menu } from 'lucide-react';
// import { Link, Outlet, useLocation } from 'react-router-dom';
// const nav = [
//   { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
//   { to: '/profile', label: 'Profile', icon: UserRound },
//   { to: '/id-card', label: 'ID card', icon: CreditCard },
// ];

// const linkClass = ({ isActive }) =>
//   `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
//     isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
//   }`;

// export default function AppLayout() {
//   const { user, logout } = useAuth();
//   const navigate = useNavigate();
//     const { pathname } = useLocation();
//   const [open, setOpen] = useState(false);

//   const handleLogout = async () => {
//     await logout();
//     navigate('/login', { replace: true });
//   };

//   return (
//     <div className="min-h-screen">
//       <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
//         <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
//           <NavLink to="/"><Logo /></NavLink>
//           {/* <nav className="hidden items-center gap-1 md:flex">
//             {nav.map(({ to, label, icon: Icon }) => (
//               <NavLink key={to} to={to} className={linkClass}><Icon className="size-4" />{label}</NavLink>
//             ))}
//           </nav> */}
//           <div className="flex items-center gap-3">
//             <div className="hidden text-right sm:block">
//               <p className="text-sm font-semibold leading-tight">{user.firstName} {user.lastName}</p>
//               <p className="text-xs text-slate-500">{user.email}</p>
//             </div>
//             <button
//               onClick={handleLogout}
//               className="grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
//               aria-label="Sign out"
//               title="Sign out"
//             >
//               <LogOut className="size-4" />
//             </button>
//           </div>
//         </div>
//         <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 md:hidden">
//           {nav.map(({ to, label, icon: Icon }) => (
//             <NavLink key={to} to={to} className={linkClass}><Icon className="size-4" />{label}</NavLink>
//           ))}
//         </nav>
//       </header>
//       <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
//         <Outlet />
//       </main>
//     </div>
//   );
// }




import { CreditCard, LayoutDashboard, LogOut, UserRound } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Logo from '../ui/Logo.jsx';
import Sidebar from './Sidebar.jsx';
import { navItems } from '../../navigation.jsx';
import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'Profile', icon: UserRound },
  { to: '/id-card', label: 'ID card', icon: CreditCard },
];

const linkClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
  }`;

export default function AppLayout({ items = navItems, badge, homePath = '/dashboard', moreLinks, wide = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
    const { pathname } = useLocation();
  const [open, setOpen] = useState(false);


    useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen">
            <Sidebar open={open} onClose={() => setOpen(false)} items={items} badge={badge} homePath={homePath} moreLinks={moreLinks} />
     <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden print:hidden">
        <button
          onClick={() => setOpen(true)}
          className="grid size-10 place-items-center rounded-xl text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
          aria-label="Open menu"
          aria-expanded={open}
        >
          <Menu className="size-5" />
        </button>
        <Link to={homePath} className="flex items-center gap-2">
          <Logo />
          {badge && <span className="rounded-md bg-accent-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900">{badge}</span>}
        </Link>
        <span className="grid size-10 place-items-center overflow-hidden rounded-full bg-brand-600 text-sm font-bold text-white">
          {user.profilePhoto?.url ? <img src={user.profilePhoto.url} alt="" className="size-full object-cover" /> : `${user.firstName[0]}${user.lastName[0]}`}
        </span>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}




















// import { useEffect, useState } from 'react';
// import { Menu } from 'lucide-react';
// import { Link, Outlet, useLocation } from 'react-router-dom';
// import { useAuth } from '../../context/AuthContext.jsx';
// import { navItems } from '../../navigation.jsx';
// import Logo from '../ui/Logo.jsx';
// import Sidebar from './Sidebar.jsx';

// /** Sidebar shell shared by the student, agent and admin areas. */
// export default function AppLayout({ items = navItems, badge, homePath = '/dashboard', moreLinks, wide = false }) {
//   const { user } = useAuth();
//   const { pathname } = useLocation();
//   const [open, setOpen] = useState(false);

//   useEffect(() => setOpen(false), [pathname]);
//   useEffect(() => {
//     if (!open) return undefined;
//     const onKey = (e) => e.key === 'Escape' && setOpen(false);
//     document.addEventListener('keydown', onKey);
//     const previous = document.body.style.overflow;
//     document.body.style.overflow = 'hidden';
//     return () => {
//       document.removeEventListener('keydown', onKey);
//       document.body.style.overflow = previous;
//     };
//   }, [open]);

//   return (
//     <div className="min-h-screen lg:pl-64 print:pl-0">
//       <Sidebar open={open} onClose={() => setOpen(false)} items={items} badge={badge} homePath={homePath} moreLinks={moreLinks} />

//       <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden print:hidden">
//         <button
//           onClick={() => setOpen(true)}
//           className="grid size-10 place-items-center rounded-xl text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
//           aria-label="Open menu"
//           aria-expanded={open}
//         >
//           <Menu className="size-5" />
//         </button>
//         <Link to={homePath} className="flex items-center gap-2">
//           <Logo />
//           {badge && <span className="rounded-md bg-accent-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900">{badge}</span>}
//         </Link>
//         <span className="grid size-10 place-items-center overflow-hidden rounded-full bg-brand-600 text-sm font-bold text-white">
//           {user.profilePhoto?.url ? <img src={user.profilePhoto.url} alt="" className="size-full object-cover" /> : `${user.firstName[0]}${user.lastName[0]}`}
//         </span>
//       </header>

//       <main className={`mx-auto px-4 py-8 sm:px-6 lg:px-10 lg:py-10 ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>
//         <Outlet />
//       </main>
//     </div>
//   );
// }
