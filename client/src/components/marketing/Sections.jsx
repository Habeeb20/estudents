import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, Briefcase, CreditCard, Lock, Percent, ScanFace, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { jobsApi } from '../../api/services.js';
import JobCard, { JobCardSkeleton } from '../jobs/JobCard.jsx';

const steps = [
  { icon: UserPlus, title: 'Create your account', text: 'Sign up and add your school details in a couple of minutes.' },
  { icon: ScanFace, title: 'Verify your face', text: 'A quick live check confirms it’s really you, not a borrowed photo.' },
  { icon: CreditCard, title: 'Pay once', text: 'A one-time payment through Paystack issues and activates your card.' },
  { icon: BadgeCheck, title: 'Use your student ID', text: 'Carry a verified digital ID and unlock student-only opportunities.' },
];

const benefits = [
  { icon: BadgeCheck, title: 'A verified student ID', text: 'Your live face is matched to your profile photo, so your ID can’t be faked or shared.', tone: 'bg-brand-50 text-brand-600' },
  { icon: Briefcase, title: 'Jobs that welcome students', text: 'Part-time, remote, internship and temporary roles from employers open to hiring students.', tone: 'bg-emerald-50 text-emerald-600' },
  { icon: Percent, title: 'Student perks', text: 'Discounts and deals from partner brands are on the way. Verified students get them first.', tone: 'bg-amber-50 text-amber-600', soon: true },
  { icon: Lock, title: 'Private and secure', text: 'Face data is stored securely, never shown publicly, and payments run on Paystack.', tone: 'bg-rose-50 text-rose-600' },
];

function Heading({ eyebrow, title, text }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-brand-600">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-slate-500">{text}</p>}
    </div>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
      <Heading eyebrow="How it works" title="From sign-up to verified in four steps" />
      <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="relative rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white">Step {i + 1}</span>
            <span className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-6" /></span>
            <h3 className="mt-5 font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Benefits() {
  return (
    <section id="benefits" className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Heading eyebrow="Why Campus Pass" title="Everything a student needs, verified" />
        <div className="mt-14 grid gap-6 sm:grid-cols-2">
          {benefits.map(({ icon: Icon, title, text, tone, soon }) => (
            <div key={title} className="flex gap-5 rounded-2xl p-6 ring-1 ring-slate-200 transition hover:shadow-lg hover:shadow-brand-600/5">
              <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-6" /></span>
              <div>
                <h3 className="flex flex-wrap items-center gap-2 font-bold">{title}{soon && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">Coming soon</span>}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Latest student jobs. Renders nothing if the jobs service is unreachable, so the page never looks broken. */
export function JobsPreview() {
  const [jobs, setJobs] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    jobsApi.list({ limit: 6 }).then((d) => !cancelled && setJobs(d.jobs)).catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed || (jobs && jobs.length === 0)) return null;

  return (
    <section id="jobs" className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-brand-600">Student jobs</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Open to students, right now</h2>
          <p className="mt-2 text-slate-500">Part-time, remote, internship and temporary roles.</p>
        </div>
        <Link to="/jobs" className="inline-flex items-center gap-2 text-sm font-bold text-brand-600 hover:text-brand-700">View all jobs<ArrowRight className="size-4" /></Link>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {jobs ? jobs.map((job) => <JobCard key={job.id} job={job} />) : Array.from({ length: 3 }, (_, i) => <JobCardSkeleton key={i} />)}
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="px-5 pb-20 sm:px-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-brand-950 px-6 py-14 text-center text-white sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-brand-600/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 size-72 rounded-full bg-accent-500/25 blur-3xl" />
        <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">Ready to get verified?</h2>
        <p className="relative mx-auto mt-3 max-w-xl text-brand-200">Create your account, confirm your face once, and carry your student ID everywhere.</p>
        <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/register" className="rounded-2xl bg-accent-500 px-8 py-4 font-bold text-slate-900 transition hover:bg-accent-400">Create free account</Link>
          <Link to="/jobs" className="rounded-2xl bg-white/10 px-8 py-4 font-bold ring-1 ring-inset ring-white/20 transition hover:bg-white/15">Browse jobs</Link>
        </div>
      </div>
    </section>
  );
}
