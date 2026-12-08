// import { Check, ExternalLink, Globe, LogOut, X } from 'lucide-react';
// import { Link, NavLink, useNavigate } from 'react-router-dom';
// import { useAuth } from '../../context/AuthContext.jsx';
// import { navItems } from '../../navigation.jsx';
// import Logo from '../ui/Logo.jsx';

// function SidebarContent({ onNavigate }) {
//   const { user, onboarding, logout } = useAuth();
//   const navigate = useNavigate();
//   const done = new Set((onboarding?.steps ?? []).filter((s) => s.done).map((s) => s.key));

//   const signOut = async () => {
//     await logout();
//     onNavigate?.();
//     navigate('/login', { replace: true });
//   };

//   return (
//     <div className="flex h-full flex-col bg-brand-950 text-white">
//       <div className="relative overflow-hidden px-5 pb-4 pt-6">
//         <div className="pointer-events-none absolute -left-10 -top-10 size-40 rounded-full bg-brand-600/40 blur-3xl" />
//         <Link to="/" onClick={onNavigate} className="relative inline-block"><Logo light /></Link>
//       </div>

//       <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main">
//         <p className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-brand-300/70">Menu</p>
//         {navItems.map(({ path, label, icon: Icon, steps }) => {
//           const complete = steps?.length && steps.every((key) => done.has(key));
//           return (
//             <NavLink
//               key={path}
//               to={path}
//               onClick={onNavigate}
//               className={({ isActive }) =>
//                 `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
//                   isActive ? 'bg-white/10 text-white' : 'text-brand-200 hover:bg-white/5 hover:text-white'
//                 }`
//               }
//             >
//               {({ isActive }) => (
//                 <>
//                   {isActive && <span className="absolute -left-3 top-2 h-[calc(100%-1rem)] w-1 rounded-r-full bg-accent-400" />}
//                   <Icon className={`size-[18px] ${isActive ? 'text-accent-400' : 'text-brand-300 group-hover:text-white'}`} />
//                   <span className="flex-1">{label}</span>
//                   {complete && (
//                     <span className="grid size-5 place-items-center rounded-full bg-emerald-400/20 text-emerald-300" title="Completed">
//                       <Check className="size-3" />
//                     </span>
//                   )}
//                 </>
//               )}
//             </NavLink>
//           );
//         })}

//         <p className="px-3 pb-2 pt-6 text-[11px] font-semibold uppercase tracking-wider text-brand-300/70">More</p>
//         <Link to="/" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-200 transition hover:bg-white/5 hover:text-white">
//           <Globe className="size-[18px] text-brand-300" />Website
//         </Link>
//         <a href="https://ejobs.com.ng" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-200 transition hover:bg-white/5 hover:text-white">
//           <ExternalLink className="size-[18px] text-brand-300" />eJobs
//         </a>
//       </nav>

//       <div className="border-t border-white/10 p-3">
//         <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
//           <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-600 text-sm font-bold ring-2 ring-white/10">
//             {user.profilePhoto?.url ? (
//               <img src={user.profilePhoto.url} alt="" className="size-full object-cover" />
//             ) : (
//               `${user.firstName[0]}${user.lastName[0]}`
//             )}
//           </span>
//           <div className="min-w-0 flex-1">
//             <p className="truncate text-sm font-semibold">{user.firstName} {user.lastName}</p>
//             <p className="truncate text-xs text-brand-300">{user.email}</p>
//           </div>
//           <button onClick={signOut} className="grid size-9 place-items-center rounded-lg text-brand-300 transition hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
//             <LogOut className="size-4" />
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function Sidebar({ open, onClose }) {
//   return (
//     <>
//       {/* Desktop: fixed sidebar */}
//       <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block print:hidden">
//         <SidebarContent />
//       </aside>

//       {/* Mobile: hamburger drawer */}
//       <div
//         className={`fixed inset-0 z-40 lg:hidden print:hidden ${open ? 'visible' : 'invisible [transition:visibility_0s_linear_300ms]'}`}
//         aria-hidden={!open}
//       >
//         <div onClick={onClose} className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
//         <aside
//           role="dialog"
//           aria-modal="true"
//           aria-label="Navigation menu"
//           className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl transition-transform duration-300 ease-out ${open ? 'translate-x-0' : '-translate-x-full'}`}
//         >
//           <button onClick={onClose} className="absolute right-3 top-5 z-10 grid size-9 place-items-center rounded-lg text-brand-200 hover:bg-white/10 hover:text-white" aria-label="Close menu">
//             <X className="size-5" />
//           </button>
//           <SidebarContent onNavigate={onClose} />
//         </aside>
//       </div>
//     </>
//   );
// }


import { Check, ExternalLink, Globe, Handshake, LogOut, ShieldCheck, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { navItems } from '../../navigation.jsx';
import Logo from '../ui/Logo.jsx';

const rowClass = 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-200 transition hover:bg-white/5 hover:text-white';

function SidebarContent({ items, badge, homePath, moreLinks, onNavigate }) {
  const { user, onboarding, agent, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const done = new Set((onboarding?.steps ?? []).filter((s) => s.done).map((s) => s.key));

  // Default "More" links for the student dashboard; admins and agents get a shortcut to their own area.
  const more = moreLinks ?? [
    ...(isAdmin ? [{ to: '/admin', label: 'Admin panel', icon: ShieldCheck }] : []),
    ...(agent?.status === 'approved' ? [{ to: '/agent', label: 'Agent dashboard', icon: Handshake }] : []),
    { to: '/', label: 'Website', icon: Globe },
    { href: 'https://ejobs.com.ng', label: 'eJobs', icon: ExternalLink },
  ];

  const signOut = async () => {
    await logout();
    onNavigate?.();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-brand-950 text-white">
      <div className="relative overflow-hidden px-5 pb-4 pt-6">
        <div className="pointer-events-none absolute -left-10 -top-10 size-40 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="relative flex items-center gap-2">
          <Link to={homePath} onClick={onNavigate}><Logo light /></Link>
          {badge && <span className="rounded-md bg-accent-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900">{badge}</span>}
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main">
        <p className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-brand-300/70">Menu</p>
        {items.map(({ path, label, icon: Icon, steps, end }) => {
          const complete = steps?.length && steps.every((key) => done.has(key));
          return (
            <NavLink
              key={path}
              to={path}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive ? 'bg-white/10 text-white' : 'text-brand-200 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute -left-3 top-2 h-[calc(100%-1rem)] w-1 rounded-r-full bg-accent-400" />}
                  <Icon className={`size-[18px] ${isActive ? 'text-accent-400' : 'text-brand-300 group-hover:text-white'}`} />
                  <span className="flex-1">{label}</span>
                  {complete && (
                    <span className="grid size-5 place-items-center rounded-full bg-emerald-400/20 text-emerald-300" title="Completed"><Check className="size-3" /></span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        <p className="px-3 pb-2 pt-6 text-[11px] font-semibold uppercase tracking-wider text-brand-300/70">More</p>
        {more.map(({ to, href, label, icon: Icon }) =>
          href ? (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={rowClass}><Icon className="size-[18px] text-brand-300" />{label}</a>
          ) : (
            <Link key={label} to={to} onClick={onNavigate} className={rowClass}><Icon className="size-[18px] text-brand-300" />{label}</Link>
          ),
        )}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-600 text-sm font-bold ring-2 ring-white/10">
            {user.profilePhoto?.url ? <img src={user.profilePhoto.url} alt="" className="size-full object-cover" /> : `${user.firstName[0]}${user.lastName[0]}`}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.firstName} {user.lastName}</p>
            <p className="truncate text-xs text-brand-300">{user.email}</p>
          </div>
          <button onClick={signOut} className="grid size-9 place-items-center rounded-lg text-brand-300 transition hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose, items = navItems, badge, homePath = '/dashboard', moreLinks }) {
  const shared = { items, badge, homePath, moreLinks };
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block print:hidden">
        <SidebarContent {...shared} />
      </aside>

      <div
        className={`fixed inset-0 z-40 lg:hidden print:hidden ${open ? 'visible' : 'invisible [transition:visibility_0s_linear_300ms]'}`}
        aria-hidden={!open}
      >
        <div onClick={onClose} className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl transition-transform duration-300 ease-out ${open ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <button onClick={onClose} className="absolute right-3 top-5 z-10 grid size-9 place-items-center rounded-lg text-brand-200 hover:bg-white/10 hover:text-white" aria-label="Close menu">
            <X className="size-5" />
          </button>
          <SidebarContent {...shared} onNavigate={onClose} />
        </aside>
      </div>
    </>
  );
}
