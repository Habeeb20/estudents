import { Link } from 'react-router-dom';
import Logo from '../ui/Logo.jsx';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-sm text-slate-500">Verified student identity, student-friendly jobs and perks, built for Nigerian students.</p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-sm sm:gap-16">
          <div>
            <p className="font-bold text-slate-900">Explore</p>
            <ul className="mt-3 space-y-2 text-slate-500">
              <li><Link to="/jobs" className="hover:text-brand-600">Student jobs</Link></li>
              <li><Link to={{ pathname: '/', hash: '#how-it-works' }} className="hover:text-brand-600">How it works</Link></li>
              <li><Link to={{ pathname: '/', hash: '#benefits' }} className="hover:text-brand-600">Benefits</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-slate-900">Account</p>
            <ul className="mt-3 space-y-2 text-slate-500">
              <li><Link to="/register" className="hover:text-brand-600">Create account</Link></li>
              <li><Link to="/login" className="hover:text-brand-600">Sign in</Link></li>
              <li><Link to="/forgot-password" className="hover:text-brand-600">Forgot password</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <p className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">© {new Date().getFullYear()} Campus Pass. All rights reserved.</p>
    </footer>
  );
}
