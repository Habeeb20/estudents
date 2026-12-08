import { BadgeCheck, ScanFace, ShieldCheck } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import Logo from '../ui/Logo.jsx';

const points = [
  { icon: ScanFace, title: 'Face-verified identity', text: 'A quick liveness check makes sure your ID is really you.' },
  { icon: BadgeCheck, title: 'One verified student ID', text: 'Issued digitally, activated the moment your payment clears.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Your face data is stored securely and never shown publicly.' },
];

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-accent-500/20 blur-3xl" />
        <Link to="/" className="relative"><Logo light /></Link>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">Your student ID, verified and always with you.</h1>
          <p className="mt-4 text-brand-200">Create your account, confirm your face once, and unlock the student benefits built for you.</p>
          <ul className="mt-10 space-y-6">
            {points.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-5 text-accent-400" />
                </span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-brand-200">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-brand-300">© {new Date().getFullYear()} eStudent</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
