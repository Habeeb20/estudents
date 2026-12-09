import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, Circle } from 'lucide-react';
import { getErrorMessage } from '../api/client.js';
import { loansApi } from '../api/loans.js';
import Alert from '../components/ui/Alert.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import ApplicationView from '../components/loans/ApplicationView.jsx';
import { Badge, Btn } from '../components/loans/ui.jsx';
import { naira } from '../components/student-shop/utils.js';
import { formatDate } from '../utils/format.js';

const PERIODS = { semester: 'semester', yearly: 'year', session: 'academic session' };

export default function Loans({ goTo }) {
  const [data, setData] = useState(null);
  const [apps, setApps] = useState([]);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [starting, setStarting] = useState(null);

  const load = useCallback(async () => {
    try {
      const [list, mine] = await Promise.all([loansApi.list(), loansApi.mine()]);
      setData(list);
      setApps(mine.applications);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const start = async (loan) => {
    if (loan.draftId) return setOpenId(loan.draftId);
    setStarting(loan.id);
    try {
      const { application } = await loansApi.start(loan.id);
      setOpenId(application.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
      load();
    } finally {
      setStarting(null);
    }
    return undefined;
  };

  if (openId) {
    return <ApplicationView id={openId} onBack={() => { setOpenId(null); load(); }} />;
  }
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return <Spinner />;

  const { requirements, loans } = data;
  const requirementRows = Object.values(requirements.items);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Student loans</h1>
        <p className="mt-1.5 text-slate-500">Get help with your school fees and repay on your own terms.</p>
      </div>

      {!requirements.allMet && (
        <section className="rounded-3xl bg-amber-50 p-6 ring-1 ring-amber-200">
          <h2 className="font-bold text-amber-900">Finish these first to apply for a loan</h2>
          <ul className="mt-4 space-y-3">
            {requirementRows.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2">
                  {item.ok ? <CheckCircle2 className="size-5 text-emerald-600" /> : <Circle className="size-5 text-amber-500" />}
                  <span className={item.ok ? 'text-slate-500 line-through' : 'font-semibold text-amber-900'}>{item.label}</span>
                </span>
                {!item.ok && <Link to={goTo(item.tab)} className="shrink-0 font-bold text-amber-800 underline">Do it now</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Available loans</h2>
        {loans.length === 0 ? (
          <p className="rounded-3xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">No loans are open right now. Check back soon.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {loans.map((loan) => (
              <article key={loan.id} className="flex flex-col rounded-3xl bg-white p-6 ring-1 ring-slate-200">
                <h3 className="text-lg font-extrabold">{loan.name}</h3>
                {loan.description && <p className="mt-1 text-sm text-slate-500">{loan.description}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {loan.institutionTypes.map((type) => (
                    <span key={type.id} className="rounded-full bg-brand-600/10 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{type.name}</span>
                  ))}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-xs text-slate-400">Amount</dt><dd className="font-bold">{naira(loan.minAmount)} – {naira(loan.maxAmount)}</dd></div>
                  <div><dt className="text-xs text-slate-400">Interest</dt><dd className="font-bold">{loan.interestPercent}% flat</dd></div>
                  <div><dt className="text-xs text-slate-400">Repay within</dt><dd className="font-bold">{loan.repaymentMonths} month(s)</dd></div>
                  <div><dt className="text-xs text-slate-400">Available</dt><dd className="font-bold">Once per {PERIODS[loan.accessPeriod]}</dd></div>
                  <div><dt className="text-xs text-slate-400">Application fee</dt><dd className="font-bold">{naira(loan.applicationFee)}</dd></div>
                </dl>
                {!loan.canApply && <p className="mt-4 text-xs font-medium text-red-600">{loan.blockedReason}</p>}
                <Btn
                  className="mt-5"
                  loading={starting === loan.id}
                  disabled={!requirements.allMet || !loan.canApply}
                  onClick={() => start(loan)}
                >
                  {loan.draftId ? 'Continue application' : 'Apply for this loan'}
                </Btn>
              </article>
            ))}
          </div>
        )}
      </div>

      {apps.length > 0 && (
        <div>
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">My applications</h2>
          <ul className="divide-y divide-slate-100 rounded-3xl bg-white ring-1 ring-slate-200">
            {apps.map((app) => (
              <li key={app.id}>
                <button type="button" onClick={() => setOpenId(app.id)} className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-slate-50">
                  <div>
                    <p className="font-bold">{app.loanName}</p>
                    <p className="text-sm text-slate-500">{naira(app.amount)} · started {formatDate(app.createdAt)}</p>
                  </div>
                  <Badge status={app.isOverdue ? 'overdue' : app.status} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}