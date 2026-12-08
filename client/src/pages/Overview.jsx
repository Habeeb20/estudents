import { ArrowRight, Check, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Panel from '../components/ui/Panel.jsx';

// `tab` matches the ids in Dashboard.jsx (overview | profile | liveness | id-card)
const STEP_META = {
  profile: { title: 'Complete your profile', text: 'Add your institution, matric number, department and level.', tab: 'profile', cta: 'Edit profile' },
  photo: { title: 'Upload a clear profile photo', text: 'Exactly one face, facing the camera, good lighting.', tab: 'profile', cta: 'Upload photo' },
  liveness: { title: 'Verify your face', text: 'A short live check. This capture becomes your ID card photo.', tab: 'liveness', cta: 'Start verification' },
  card: { title: 'Get your student ID card', text: 'Pay once to issue and activate your card.', tab: 'id-card', cta: 'Get my card' },
};

export default function Overview() {
  const { user, onboarding } = useAuth();
  const steps = onboarding?.steps ?? [];
  const doneCount = steps.filter((s) => s.done).length;
  const firstOpen = steps.findIndex((s) => !s.done);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Hi {user.firstName}, welcome.</h1>
        <p className="mt-1.5 text-slate-500">
          {onboarding?.completed ? 'Your student ID is active.' : `${doneCount} of ${steps.length} steps done. Finish them to get your student ID.`}
        </p>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={steps.length}>
        <div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${steps.length ? (doneCount / steps.length) * 100 : 0}%` }} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {steps.map((step, index) => {
          const meta = STEP_META[step.key];
          if (!meta) return null;
          const locked = !step.done && index > firstOpen;
          const current = index === firstOpen;
          return (
            <Panel key={step.key} className={current ? 'ring-2 ring-brand-600' : locked ? 'opacity-60' : ''}>
              <div className="flex items-start gap-4">
                <span className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${step.done ? 'bg-emerald-100 text-emerald-700' : current ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {step.done ? <Check className="size-5" /> : locked ? <Lock className="size-4" /> : index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">{meta.title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{meta.text}</p>
                  {!locked && (
                    <Link to={`/dashboard?tab=${meta.tab}`} className={`mt-4 inline-flex items-center gap-1.5 text-sm font-semibold ${current ? 'text-brand-600 hover:text-brand-700' : 'text-slate-600 hover:text-slate-900'}`}>
                      {step.done ? 'View' : meta.cta}<ArrowRight className="size-4" />
                    </Link>
                  )}
                  {locked && <p className="mt-4 text-xs font-medium text-slate-400">Finish the previous step first</p>}
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}