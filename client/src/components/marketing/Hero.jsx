import { ArrowRight, BadgeCheck, Briefcase, ScanFace, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { demoAvatar } from '../../assets/demoAvatar.js';
import { useAuth } from '../../context/AuthContext.jsx';
import StudentIdCard from '../StudentIdCard.jsx';

const demoCard = {
  fullName: 'Amina Bello',
  institution: 'University of Lagos',
  department: 'Computer Science',
  matricNumber: '190401012',
  level: '300',
  cardNumber: '482199370412',
  issuedAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 330 * 86400000).toISOString(),
  photoUrl: demoAvatar,
};

const highlights = [
  { icon: ScanFace, text: 'Face-verified ID' },
  { icon: Zap, text: 'Activated instantly' },
  { icon: ShieldCheck, text: 'Secured by Paystack' },
];

const delay = (ms) => ({ animationDelay: `${ms}ms` });

export default function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative isolate overflow-hidden bg-brand-950 text-white">
      {/* backdrop */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -left-40 -top-40 size-[34rem] rounded-full bg-brand-600/50 blur-3xl" />
        <div className="absolute -right-32 top-20 size-[30rem] rounded-full bg-accent-500/20 blur-3xl" />
        <div className="absolute bottom-10 left-1/3 size-[26rem] rounded-full bg-fuchsia-500/15 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.10] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-32 pt-28 sm:px-6 sm:pt-32 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-40 lg:pt-40">
        {/* copy */}
        <div className="text-center lg:text-left">
          <span className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-brand-100 ring-1 ring-white/15 backdrop-blur">
            <Sparkles className="size-4 text-accent-400" />Now issuing verified student IDs
          </span>

          <h1 className="animate-fade-up mt-6 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.25rem]" style={delay(80)}>
            Your student life,{' '}
            <span className="bg-linear-to-r from-accent-300 via-accent-400 to-orange-300 bg-clip-text text-transparent">verified</span>{' '}
            &amp; rewarded.
          </h1>

          <p className="animate-fade-up mx-auto mt-6 max-w-xl text-base leading-relaxed text-brand-200 sm:text-lg lg:mx-0" style={delay(160)}>
            Get a face-verified digital student ID, then find part-time, remote and internship jobs that welcome students, all in one place.
          </p>

          <div className="animate-fade-up mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center lg:justify-start" style={delay(240)}>
            <Link
              to={user ? '/id-card' : '/register'}
              className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-accent-500 px-7 py-4 text-base font-bold text-slate-900 shadow-lg shadow-accent-500/25 transition hover:-translate-y-0.5 hover:bg-accent-400"
            >
              {user ? 'Go to my ID card' : 'Get your student ID'}
              <ArrowRight className="size-5 transition group-hover:translate-x-1" />
            </Link>
            <Link
              to="/jobs"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 px-7 py-4 text-base font-bold text-white ring-1 ring-inset ring-white/20 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/15"
            >
              <Briefcase className="size-5" />Browse student jobs
            </Link>
          </div>

          <ul className="animate-fade-up mt-10 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm font-medium text-brand-200 lg:justify-start" style={delay(320)}>
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex items-center gap-2"><Icon className="size-4 text-accent-400" />{text}</li>
            ))}
          </ul>
        </div>

        {/* visual */}
        <div className="animate-fade-up relative mx-auto w-full max-w-[26rem] py-12 sm:max-w-[30rem]" style={delay(200)} aria-hidden="true">
          <div className="absolute inset-x-6 bottom-10 top-16 -rotate-6 rounded-[2rem] bg-linear-to-br from-accent-400/30 to-fuchsia-500/20 blur-sm" />
          <div className="absolute inset-x-3 bottom-12 top-14 rotate-3 rounded-[2rem] bg-brand-500/30 ring-1 ring-white/10" />

          <div className="animate-float relative -rotate-3 transition duration-500 hover:rotate-0">
            <StudentIdCard data={demoCard} showFlip={false} />
          </div>

          <div className="animate-float-slow absolute left-2 top-1 flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-slate-900 shadow-xl shadow-slate-950/30 sm:-left-4">
            <span className="grid size-8 place-items-center rounded-full bg-emerald-100 text-emerald-600"><BadgeCheck className="size-5" /></span>
            <span className="text-left leading-tight"><span className="block text-xs text-slate-500">Identity</span><span className="block text-sm font-bold">Face verified</span></span>
          </div>

          <div className="animate-float absolute bottom-1 right-2 flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-slate-900 shadow-xl shadow-slate-950/30 sm:-right-4">
            <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-brand-600"><Briefcase className="size-4" /></span>
            <span className="text-left leading-tight"><span className="block text-xs text-slate-500">Open to students</span><span className="block text-sm font-bold">Part-time · Remote</span></span>
          </div>
        </div>
      </div>

      {/* curved divider */}
      <svg className="absolute inset-x-0 bottom-0 block w-full text-slate-50" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
        <path fill="currentColor" d="M0 90V40C240 5 480 0 720 22s480 48 720 8v60H0Z" />
      </svg>
    </section>
  );
}
