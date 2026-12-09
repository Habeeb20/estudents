import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Fingerprint,
  GraduationCap,
  Lock,
  LogIn,
  PenLine,
  Percent,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {fetchPublicLoans} from '../api/loans.js';
import { naira } from '../components/student-shop/utils.js';
import { useAuth } from '../context/AuthContext.jsx';

const PERIODS = { semester: 'semester', yearly: 'year', session: 'academic session' };
const DASHBOARD_LOANS = '/dashboard?tab=loans';

const STEPS = [
  { icon: ShieldCheck, title: 'Get ready', text: 'Verify your NIN, complete face verification and hold an active student ID card.' },
  { icon: FileText, title: 'Apply', text: 'Upload your documents, add two guarantors and sign the loan agreement.' },
  { icon: Wallet, title: 'Pay the fee', text: 'Pay the application fee online and we review your application.' },
  { icon: Banknote, title: 'Get paid, then repay', text: 'Once approved, the loan is paid out. Repay on time and upload your receipt.' },
];

const REQUIREMENTS = [
  { icon: Fingerprint, text: 'Verified NIN' },
  { icon: ScanFace, text: 'Face verification (liveness)' },
  { icon: CreditCard, text: 'Active student ID card on this platform' },
  { icon: FileText, text: 'School ID card, JAMB result and admission letter' },
  { icon: FileText, text: 'Latest CGPA result (second year and above)' },
  { icon: Users, text: 'Two guarantors, each with an ID card' },
  { icon: PenLine, text: 'Signed loan agreement' },
];

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-brand-600/10 text-brand-700">
        <Icon className="size-4" />
      </span>
      <div>
        <dt className="text-xs text-slate-400">{label}</dt>
        <dd className="text-sm font-bold text-slate-900">{value}</dd>
      </div>
    </div>
  );
}

function LoanCard({ loan, loggedIn, loginPath }) {
  return (
    <article className="group flex flex-col rounded-3xl bg-white p-6 ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/10 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl font-extrabold tracking-tight">{loan.name}</h3>
        <span className="shrink-0 rounded-full bg-accent-400/20 px-3 py-1 text-xs font-bold text-slate-800">
          Once per {PERIODS[loan.accessPeriod]}
        </span>
      </div>
      {loan.description && <p className="mt-2 text-sm leading-relaxed text-slate-500">{loan.description}</p>}

      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-slate-400">You can borrow</p>
      <p className="text-2xl font-extrabold tracking-tight text-brand-700">
        {naira(loan.minAmount)} – {naira(loan.maxAmount)}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-4">
        <Fact icon={Percent} label="Interest" value={loan.interestPercent > 0 ? `${loan.interestPercent}% flat` : 'No interest'} />
        <Fact icon={CalendarClock} label="Repay within" value={`${loan.repaymentMonths} month${loan.repaymentMonths === 1 ? '' : 's'}`} />
        <Fact icon={Wallet} label="Application fee" value={naira(loan.applicationFee)} />
        <Fact icon={Clock} label="Rule" value={loan.requirePreviousRepaid ? 'One loan at a time' : 'More than one allowed'} />
      </dl>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {loan.institutionTypes.map((name) => (
          <span key={name} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{name}</span>
        ))}
      </div>

      <div className="mt-auto pt-6">
        {loggedIn ? (
          <Link
            to={DASHBOARD_LOANS}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98]"
          >
            Continue to apply
            <ArrowRight className="size-4" />
          </Link>
        ) : (
          <>
            <Link
              to={loginPath}
              state={{ from: DASHBOARD_LOANS }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.98]"
            >
              <LogIn className="size-4" />
              Log in to apply
            </Link>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Lock className="size-3" />
              You need to log in before you can continue
            </p>
          </>
        )}
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse space-y-4 rounded-3xl bg-white p-7 ring-1 ring-slate-200">
      <div className="h-6 w-2/3 rounded-full bg-slate-200" />
      <div className="h-4 w-full rounded-full bg-slate-200" />
      <div className="h-8 w-1/2 rounded-full bg-slate-200" />
      <div className="grid grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-10 rounded-xl bg-slate-200" />)}
      </div>
      <div className="h-12 rounded-2xl bg-slate-200" />
    </div>
  );
}

export default function LoansLanding({ loginPath = '/login', registerPath = '/register' }) {
  const { user } = useAuth();
  const loggedIn = Boolean(user);

  const [loans, setLoans] = useState([]);
  const [status, setStatus] = useState('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setLoans((await fetchPublicLoans()).loans);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const biggest = useMemo(() => loans.reduce((max, loan) => Math.max(max, loan.maxAmount), 0), [loans]);
  const fees = useMemo(() => [...new Set(loans.map((loan) => loan.applicationFee))], [loans]);
  const feeText = fees.length === 1 ? `the ${naira(fees[0])} application fee` : 'the application fee';

  const primaryCta = loggedIn ? (
    <Link
      to={DASHBOARD_LOANS}
      className="inline-flex items-center gap-2 rounded-2xl bg-accent-400 px-6 py-3.5 text-sm font-extrabold text-slate-900 shadow-lg shadow-accent-500/30 transition hover:bg-accent-500 active:scale-[0.98]"
    >
      Go to my loans <ArrowRight className="size-4" />
    </Link>
  ) : (
    <>
      <Link
        to={loginPath}
        state={{ from: DASHBOARD_LOANS }}
        className="inline-flex items-center gap-2 rounded-2xl bg-accent-400 px-6 py-3.5 text-sm font-extrabold text-slate-900 shadow-lg shadow-accent-500/30 transition hover:bg-accent-500 active:scale-[0.98]"
      >
        <LogIn className="size-4" />
        Log in to apply
      </Link>
      <Link
        to={registerPath}
        className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-6 py-3.5 text-sm font-bold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
      >
        Create an account
      </Link>
    </>
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-16 px-4 py-10 sm:px-6 sm:py-14">
      {/* hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-600 via-brand-800 to-brand-950 px-6 py-12 text-white shadow-2xl shadow-brand-900/30 sm:px-12 sm:py-16">
        <div className="absolute -right-16 -top-24 size-80 rounded-full bg-brand-400/25 blur-3xl" />
        <div className="absolute -bottom-28 -left-10 size-72 rounded-full bg-accent-500/15 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ring-1 ring-white/20">
            <GraduationCap className="size-4 text-accent-400" />
            Student loans
          </span>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            School fees shouldn’t hold you back.{' '}
            <span className="text-accent-400">You can apply for a loan too.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-brand-200 sm:text-lg">
            Verified students on the platform can borrow towards their school fees and repay on clear, fixed terms.
            {biggest > 0 && ` Loans go up to ${naira(biggest)}.`}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">{primaryCta}</div>
          {!loggedIn && (
            <p className="mt-4 flex items-center gap-2 text-sm text-white/70">
              <Lock className="size-4" />
              You’ll need to log in to apply or see your eligibility.
            </p>
          )}
        </div>
      </section>

      {/* available loans */}
      <section>
        <div className="mb-8 max-w-2xl">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Loans available right now</h2>
          <p className="mt-2 text-slate-500">Pick the one that fits your school. Log in to start your application.</p>
        </div>

        {status === 'loading' && (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {status === 'error' && (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center ring-1 ring-slate-200">
            <AlertCircle className="mx-auto size-10 text-red-500" />
            <p className="mt-3 text-lg font-bold">We couldn’t load the loans</p>
            <p className="mt-1 text-sm text-slate-500">Check your connection and try again.</p>
            <button
              type="button"
              onClick={load}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <RefreshCw className="size-4" />
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && loans.length === 0 && (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-10 text-center ring-1 ring-slate-200">
            <Banknote className="mx-auto size-10 text-brand-600" />
            <p className="mt-3 text-lg font-bold">No loans are open right now</p>
            <p className="mt-1 text-sm text-slate-500">New loans are added regularly, so check back soon.</p>
          </div>
        )}

        {status === 'ready' && loans.length > 0 && (
          <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
            {loans.map((loan) => (
              <LoanCard key={loan.id} loan={loan} loggedIn={loggedIn} loginPath={loginPath} />
            ))}
          </div>
        )}
      </section>

      {/* how it works */}
      <section>
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="relative rounded-3xl bg-white p-6 ring-1 ring-slate-200">
              <span className="absolute right-5 top-4 text-5xl font-black text-slate-100">{index + 1}</span>
              <span className="relative grid size-11 place-items-center rounded-2xl bg-brand-600 text-white">
                <Icon className="size-5" />
              </span>
              <h3 className="relative mt-4 font-bold">{title}</h3>
              <p className="relative mt-1.5 text-sm leading-relaxed text-slate-500">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* requirements + final call to action */}
      <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-3xl bg-white p-7 ring-1 ring-slate-200 sm:p-8">
          <h2 className="text-xl font-extrabold tracking-tight">What you’ll need</h2>
          <p className="mt-1 text-sm text-slate-500">Have these ready, and {feeText} is paid online when you submit.</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {REQUIREMENTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                <span className="font-medium text-slate-700">{text}</span>
                <Icon className="sr-only" />
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-center rounded-3xl bg-slate-900 p-7 text-white sm:p-8">
          <h2 className="text-xl font-extrabold tracking-tight">Ready to apply?</h2>
          <p className="mt-2 text-sm text-slate-300">
            {loggedIn
              ? 'Open your loans to see what you qualify for and start your application.'
              : 'Log in with your student account to see your eligibility and start your application. New here? Create an account first.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">{primaryCta}</div>
        </div>
      </section>
    </div>
  );
}