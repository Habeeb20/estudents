// import { useEffect, useState } from 'react';
// import {
//   ArrowLeft, BadgeCheck, Banknote, Briefcase, CalendarClock, Check, ExternalLink, FileText, GraduationCap,
//   Layers, MapPin, SearchX, Sparkles, Users, Video, X,
// } from 'lucide-react';
// import { Link, useParams } from 'react-router-dom';
// import { getErrorMessage } from '../api/client.js';
// import { jobsApi } from '../api/services.js';
// import CompanyLogo from '../components/jobs/CompanyLogo.jsx';
// import WorkTypeBadge from '../components/jobs/WorkTypeBadge.jsx';
// import Alert from '../components/ui/Alert.jsx';
// import Button from '../components/ui/Button.jsx';
// import Spinner from '../components/ui/Spinner.jsx';
// import { daysLeft, formatDate, formatSalary, timeAgo } from '../utils/format.js';

// function Fact({ icon: Icon, label, value }) {
//   if (!value) return null;
//   return (
//     <div className="flex items-start gap-3">
//       <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><Icon className="size-4" /></span>
//       <div className="min-w-0">
//         <dt className="text-xs font-medium text-slate-500">{label}</dt>
//         <dd className="mt-0.5 break-words text-sm font-semibold text-slate-900">{value}</dd>
//       </div>
//     </div>
//   );
// }

// function Section({ title, children }) {
//   return (
//     <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
//       <h2 className="text-lg font-bold">{title}</h2>
//       <div className="mt-3">{children}</div>
//     </section>
//   );
// }

// function Requirement({ ok, label }) {
//   return (
//     <li className="flex items-center gap-2.5 text-sm">
//       <span className={`grid size-5 place-items-center rounded-full ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
//         {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
//       </span>
//       <span className={ok ? 'text-slate-700' : 'text-slate-400'}>{label}</span>
//     </li>
//   );
// }

// export default function JobDetails() {
//   const { id } = useParams();
//   const [job, setJob] = useState(null);
//   const [error, setError] = useState(null);

//   useEffect(() => {
//     let cancelled = false;
//     setJob(null);
//     setError(null);
//     window.scrollTo({ top: 0 });
//     jobsApi
//       .get(id)
//       .then((data) => !cancelled && setJob(data.job))
//       .catch((err) => !cancelled && setError({ status: err.response?.status, message: getErrorMessage(err) }));
//     return () => {
//       cancelled = true;
//     };
//   }, [id]);

//   if (error?.status === 404) {
//     return (
//       <div className="mx-auto max-w-md rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200">
//         <SearchX className="mx-auto size-10 text-slate-300" />
//         <h1 className="mt-4 text-xl font-bold">This job is no longer available</h1>
//         <p className="mt-1 text-sm text-slate-500">It may have been filled, closed or expired.</p>
//         <Link to="/jobs" className="mt-6 inline-block"><Button>Browse student jobs</Button></Link>
//       </div>
//     );
//   }
//   if (error) return <Alert tone="error" title="We couldn’t load this job">{error.message}</Alert>;
//   if (!job) return <Spinner label="Loading job…" />;

//   const place = [job.location.localGovernment, job.location.city, job.location.state].filter(Boolean).join(', ');
//   const left = daysLeft(job.expiryDate);
//   const hasBody = job.summary || job.description.length > 0;
//   const hasProcess = [job.requireCoverLetter, job.requiredDocumentUpload, job.virtualInterview].some((v) => typeof v === 'boolean');
//   const jobPage = job.applyUrl.split('#')[0];

//   const applyButton = (className = '') => (
//     <a
//       href={job.applyUrl}
//       target="_blank"
//       rel="noopener noreferrer"
//       className={`inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-brand-600/30 transition hover:bg-brand-700 ${className}`}
//     >
//       Apply for this job<ExternalLink className="size-4" />
//     </a>
//   );

//   return (
//     <div className="pb-24 lg:pb-0">
//       <Link to="/jobs" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-slate-900">
//         <ArrowLeft className="size-4" />All student jobs
//       </Link>

//       <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
//         <div className="space-y-6">
//           {/* header */}
//           <section className="relative overflow-hidden rounded-2xl bg-brand-950 p-5 text-white sm:p-7">
//             <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-brand-600/40 blur-3xl" />
//             <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
//               <CompanyLogo name={job.company.name} src={job.company.logo} className="size-16 text-xl" />
//               <div className="min-w-0 flex-1">
//                 <div className="flex flex-wrap items-center gap-2">
//                   <WorkTypeBadge type={job.workType} />
//                   <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-300/30"><BadgeCheck className="size-3.5" />Open to students</span>
//                   {job.isBoosted && <span className="inline-flex items-center gap-1 rounded-full bg-accent-400/20 px-2.5 py-1 text-xs font-bold text-accent-300"><Sparkles className="size-3" />Featured</span>}
//                 </div>
//                 <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{job.title}</h1>
//                 <p className="mt-1 text-brand-200">{job.company.name}{place && <span className="text-brand-300"> · {place}</span>}</p>
//               </div>
//             </div>
//             <p className="relative mt-5 text-xs text-brand-300">Posted {timeAgo(job.createdAt)}{left != null && left >= 0 && <> · Closes in {left} {left === 1 ? 'day' : 'days'}</>}</p>
//           </section>

//           {/* key facts (mobile + tablet) */}
//           <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6 lg:hidden">
//             <dl className="grid gap-4 sm:grid-cols-2">
//               <Fact icon={Banknote} label="Salary" value={formatSalary(job.salary)} />
//               <Fact icon={MapPin} label="Location" value={place} />
//               <Fact icon={Users} label="Openings" value={job.openings} />
//               <Fact icon={CalendarClock} label="Application deadline" value={formatDate(job.expiryDate)} />
//             </dl>
//           </section>

//           {job.summary && <Section title="Job summary"><p className="leading-relaxed text-slate-600">{job.summary}</p></Section>}

//           {job.description.length > 0 && (
//             <Section title="Responsibilities & description">
//               <ul className="space-y-2.5">
//                 {job.description.map((line, i) => (
//                   <li key={i} className="flex gap-3 text-slate-600">
//                     <Check className="mt-1 size-4 shrink-0 text-brand-600" /><span className="leading-relaxed">{line}</span>
//                   </li>
//                 ))}
//               </ul>
//             </Section>
//           )}

//           {!hasBody && (
//             <Alert tone="info" title="Full description on eJobs">
//               The complete job description and requirements are on the employer’s eJobs page.{' '}
//               <a href={jobPage} target="_blank" rel="noopener noreferrer" className="font-semibold underline">View on eJobs</a>
//             </Alert>
//           )}

//           {(job.minimumQualification || job.experienceLength || job.jobLevel) && (
//             <Section title="Requirements">
//               <dl className="grid gap-4 sm:grid-cols-2">
//                 <Fact icon={GraduationCap} label="Minimum qualification" value={job.minimumQualification} />
//                 <Fact icon={Briefcase} label="Experience" value={job.experienceLength} />
//                 <Fact icon={Layers} label="Job level" value={job.jobLevel} />
//               </dl>
//             </Section>
//           )}

//           {job.skills.length > 0 && (
//             <Section title="Skills">
//               <div className="flex flex-wrap gap-2">
//                 {job.skills.map((skill) => <span key={skill} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700 ring-1 ring-inset ring-brand-200">{skill}</span>)}
//               </div>
//             </Section>
//           )}

//           {hasProcess && (
//             <Section title="How to apply">
//               <ul className="space-y-3">
//                 {typeof job.requireCoverLetter === 'boolean' && <Requirement ok={job.requireCoverLetter} label="Cover letter required" />}
//                 {typeof job.requiredDocumentUpload === 'boolean' && <Requirement ok={job.requiredDocumentUpload} label="Document upload required (CV or certificates)" />}
//                 {typeof job.virtualInterview === 'boolean' && <Requirement ok={job.virtualInterview} label="Interview held virtually" />}
//               </ul>
//             </Section>
//           )}

//           {job.tags.length > 0 && (
//             <div className="flex flex-wrap gap-2">
//               {job.tags.map((tag) => <span key={tag} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">#{tag}</span>)}
//             </div>
//           )}
//         </div>

//         {/* sticky sidebar (desktop) */}
//         <aside className="hidden space-y-4 lg:sticky lg:top-6 lg:block">
//           <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
//             <p className="text-xs font-medium text-slate-500">Salary</p>
//             <p className="mt-1 text-2xl font-extrabold tracking-tight">{formatSalary(job.salary)}</p>
//             {applyButton('mt-5 w-full')}
//             <p className="mt-3 text-center text-xs text-slate-400">You’ll finish your application on eJobs</p>

//             <dl className="mt-6 space-y-4 border-t border-slate-100 pt-6">
//               <Fact icon={MapPin} label="Location" value={place} />
//               <Fact icon={Users} label="Openings" value={job.openings} />
//               <Fact icon={Briefcase} label="Industry" value={job.industry} />
//               <Fact icon={FileText} label="Function" value={job.jobFunction} />
//               <Fact icon={CalendarClock} label="Application deadline" value={formatDate(job.expiryDate)} />
//               <Fact icon={CalendarClock} label="Vacancy duration" value={job.vacancyDuration} />
//             </dl>
//           </div>
//         </aside>
//       </div>

//       {/* sticky apply bar (mobile) */}
//       <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))]">
//         <div className="mx-auto flex max-w-xl items-center gap-4">
//           <div className="min-w-0 flex-1">
//             <p className="truncate text-sm font-extrabold">{formatSalary(job.salary)}</p>
//             <p className="truncate text-xs text-slate-500">{job.title}</p>
//           </div>
//           {applyButton('shrink-0')}
//         </div>
//       </div>
//     </div>
//   );
// }







import { useEffect, useState } from 'react';
import {
  ArrowLeft, BadgeCheck, Banknote, Briefcase, Building2, CalendarClock, Check, Clock, ExternalLink, Eye, FileText,
  GraduationCap, Heart, HelpCircle, Layers, Mail, MapPin, SearchX, Share2, Sparkles, UserPlus, Users, Video, X,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getErrorMessage } from '../api/client.js';
import { jobsApi } from '../api/services.js';
import CompanyLogo from '../components/jobs/CompanyLogo.jsx';
import WorkTypeBadge from '../components/jobs/WorkTypeBadge.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { daysLeft, formatDate, formatSalary, timeAgo } from '../utils/format.js';

function Fact({ icon: Icon, label, value, href }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><Icon className="size-4" /></span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-semibold text-slate-900">
          {href ? <a href={href} className="underline decoration-slate-300 hover:decoration-slate-900">{value}</a> : value}
        </dd>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Requirement({ ok, label }) {
  return (
    <li className="flex items-center gap-2.5 text-sm">
      <span className={`grid size-5 place-items-center rounded-full ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
        {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
      </span>
      <span className={ok ? 'text-slate-700' : 'text-slate-400'}>{label}</span>
    </li>
  );
}

function Stat({ icon: Icon, label, value }) {
  if (value === undefined || value === null) return null;
  return (
    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
      <Icon className="size-4 text-slate-400" />
      <div>
        <p className="text-sm font-bold leading-none text-slate-900">{value}</p>
        <p className="mt-1 text-[11px] leading-none text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function BulletList({ items }) {
  return (
    <ul className="space-y-2.5">
      {items.map((line, i) => (
        <li key={i} className="flex gap-3 text-slate-600">
          <Check className="mt-1 size-4 shrink-0 text-brand-600" /><span className="leading-relaxed">{line}</span>
        </li>
      ))}
    </ul>
  );
}

export default function JobDetails() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setJob(null);
    setError(null);
    window.scrollTo({ top: 0 });
    jobsApi
      .get(id)
      .then((data) => !cancelled && setJob(data.job))
      .catch((err) => !cancelled && setError({ status: err.response?.status, message: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error?.status === 404) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200">
        <SearchX className="mx-auto size-10 text-slate-300" />
        <h1 className="mt-4 text-xl font-bold">This job is no longer available</h1>
        <p className="mt-1 text-sm text-slate-500">It may have been filled, closed or expired.</p>
        <Link to="/jobs" className="mt-6 inline-block"><Button>Browse student jobs</Button></Link>
      </div>
    );
  }
  if (error) return <Alert tone="error" title="We couldn’t load this job">{error.message}</Alert>;
  if (!job) return <Spinner label="Loading job…" />;

  const loc = job.location || {};
  const place = [loc.localGovernment, loc.city, loc.state].filter(Boolean).join(', ');
  const left = daysLeft(job.expiryDate);
  const description = job.description || [];
  const skills = job.skills || [];
  const tags = job.tags || [];
  const interviewQuestions = job.interviewQuestions || [];
  const additionalQuestions = job.additionalInterviewQuestions || [];
  const hasBody = job.summary || description.length > 0;
  const hasProcess = [job.requireCoverLetter, job.requiredDocumentUpload, job.virtualInterview].some((v) => typeof v === 'boolean');
  const hasRequirements = job.minimumQualification || job.experienceLength || job.jobLevel;
  const hasStats = [job.totalViews, job.likeCount, job.followCount, job.shareCount].some((v) => typeof v === 'number');
  const jobPage = job.applyUrl.split('#')[0];

  // One list of facts, reused by the mobile card and the desktop sidebar.
  const facts = [
    { icon: Banknote, label: 'Salary', value: formatSalary(job.salary), mobileOnly: true },
    { icon: MapPin, label: 'Location', value: place },
    { icon: Users, label: 'Openings', value: job.openings },
    { icon: Briefcase, label: 'Industry', value: job.industry },
    { icon: FileText, label: 'Function', value: job.jobFunction },
    { icon: Building2, label: 'Work type', value: job.workType, mobileOnly: true },
    { icon: BadgeCheck, label: 'Open to students', value: job.openForStudents },
    { icon: CalendarClock, label: 'Posted', value: formatDate(job.createdAt) },
    { icon: CalendarClock, label: 'Application deadline', value: formatDate(job.expiryDate) },
    { icon: Clock, label: 'Vacancy duration', value: job.vacancyDuration },
    { icon: Mail, label: 'Contact', value: job.contactEmail, href: job.contactEmail ? `mailto:${job.contactEmail}` : undefined },
  ];

  const applyButton = (className = '') => (
    <a
      href={job.applyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-brand-600/30 transition hover:bg-brand-700 ${className}`}
    >
      Apply for this job<ExternalLink className="size-4" />
    </a>
  );

  return (
    <div className="pb-24 lg:pb-0">
      <Link to="/jobs" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-slate-900">
        <ArrowLeft className="size-4" />All student jobs
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {/* header */}
          <section className="relative overflow-hidden rounded-2xl bg-brand-950 p-5 text-white sm:p-7">
            <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-brand-600/40 blur-3xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <CompanyLogo name={job.company.name} src={job.company.logo} className="size-16 text-xl" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <WorkTypeBadge type={job.workType} />
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-300/30"><BadgeCheck className="size-3.5" />Open to students</span>
                  {job.virtualInterview === true && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-brand-100 ring-1 ring-inset ring-white/20"><Video className="size-3.5" />Virtual interview</span>}
                  {(job.isBoosted || job.featuredJob) && <span className="inline-flex items-center gap-1 rounded-full bg-accent-400/20 px-2.5 py-1 text-xs font-bold text-accent-300"><Sparkles className="size-3" />Featured</span>}
                </div>
                <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{job.title}</h1>
                <p className="mt-1 text-brand-200">{job.company.name}{place && <span className="text-brand-300"> · {place}</span>}</p>
              </div>
            </div>
            <p className="relative mt-5 text-xs text-brand-300">Posted {timeAgo(job.createdAt)}{left != null && left >= 0 && <> · Closes in {left} {left === 1 ? 'day' : 'days'}</>}</p>
          </section>

          {/* key facts (mobile + tablet) */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6 lg:hidden">
            <dl className="grid gap-4 sm:grid-cols-2">
              {facts.map((f) => <Fact key={f.label} {...f} />)}
            </dl>
          </section>

          {job.summary && <Section title="Job summary"><p className="leading-relaxed text-slate-600">{job.summary}</p></Section>}

          {description.length > 0 && (
            <Section title="Responsibilities & description"><BulletList items={description} /></Section>
          )}

          {!hasBody && (
            <Alert tone="info" title="Full description on eJobs">
              The complete job description and requirements are on the employer’s eJobs page.{' '}
              <a href={jobPage} target="_blank" rel="noopener noreferrer" className="font-semibold underline">View on eJobs</a>
            </Alert>
          )}

          {hasRequirements && (
            <Section title="Requirements">
              <dl className="grid gap-4 sm:grid-cols-2">
                <Fact icon={GraduationCap} label="Minimum qualification" value={job.minimumQualification} />
                <Fact icon={Briefcase} label="Experience" value={job.experienceLength} />
                <Fact icon={Layers} label="Job level" value={job.jobLevel} />
              </dl>
            </Section>
          )}

          {skills.length > 0 && (
            <Section title="Skills">
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => <span key={skill} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700 ring-1 ring-inset ring-brand-200">{skill}</span>)}
              </div>
            </Section>
          )}

          {hasProcess && (
            <Section title="How to apply">
              <ul className="space-y-3">
                {typeof job.requireCoverLetter === 'boolean' && <Requirement ok={job.requireCoverLetter} label="Cover letter required" />}
                {typeof job.requiredDocumentUpload === 'boolean' && <Requirement ok={job.requiredDocumentUpload} label="Document upload required (CV or certificates)" />}
                {typeof job.virtualInterview === 'boolean' && <Requirement ok={job.virtualInterview} label="Interview held virtually" />}
              </ul>
            </Section>
          )}

          {(interviewQuestions.length > 0 || additionalQuestions.length > 0) && (
            <Section title="Interview questions">
              <div className="space-y-5">
                {interviewQuestions.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><HelpCircle className="size-4 text-brand-600" />Screening questions</p>
                    <BulletList items={interviewQuestions} />
                  </div>
                )}
                {additionalQuestions.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><HelpCircle className="size-4 text-brand-600" />Additional questions</p>
                    <BulletList items={additionalQuestions} />
                  </div>
                )}
              </div>
            </Section>
          )}

          {hasStats && (
            <Section title="Activity">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat icon={Eye} label="Views" value={job.totalViews} />
                <Stat icon={Heart} label="Likes" value={job.likeCount} />
                <Stat icon={UserPlus} label="Followers" value={job.followCount} />
                <Stat icon={Share2} label="Shares" value={job.shareCount} />
              </div>
            </Section>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => <span key={tag} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">#{tag}</span>)}
            </div>
          )}
        </div>

        {/* sticky sidebar (desktop) */}
        <aside className="hidden space-y-4 lg:sticky lg:top-6 lg:block">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Salary</p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight">{formatSalary(job.salary)}</p>
            {applyButton('mt-5 w-full')}
            <p className="mt-3 text-center text-xs text-slate-400">You’ll finish your application on eJobs</p>

            <dl className="mt-6 space-y-4 border-t border-slate-100 pt-6">
              {facts.filter((f) => !f.mobileOnly).map((f) => <Fact key={f.label} {...f} />)}
            </dl>
          </div>
        </aside>
      </div>

      {/* sticky apply bar (mobile) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-xl items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold">{formatSalary(job.salary)}</p>
            <p className="truncate text-xs text-slate-500">{job.title}</p>
          </div>
          {applyButton('shrink-0')}
        </div>
      </div>
    </div>
  );
}