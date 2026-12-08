// import { useEffect, useState } from 'react';
// import { BadgeCheck, Check, CircleDashed, CreditCard, Printer, ShieldCheck } from 'lucide-react';
// import { Link } from 'react-router-dom';
// import { getErrorMessage } from '../api/client.js';
// import { cardApi, paymentApi } from '../api/services.js';
// import Alert from '../components/ui/Alert.jsx';
// import Button from '../components/ui/Button.jsx';
// import Panel from '../components/ui/Panel.jsx';
// import Spinner from '../components/ui/Spinner.jsx';
// import StudentIdCard from '../components/StudentIdCard.jsx';
// import { formatDate, formatNaira } from '../utils/format.js';

// const REQUIREMENTS = [
//   { key: 'profileComplete', label: 'Complete your profile', to: '/profile' },
//   { key: 'photoUploaded', label: 'Upload a profile photo', to: '/profile' },
//   { key: 'livenessPassed', label: 'Verify your face', to: '/liveness' },
// ];

// export default function IdCard() {
//   const [view, setView] = useState(null);
//   const [error, setError] = useState('');
//   const [paying, setPaying] = useState(false);

//   useEffect(() => {
//     cardApi.get().then(setView).catch((err) => setError(getErrorMessage(err)));
//   }, []);

//   const pay = async () => {
//     setPaying(true);
//     setError('');
//     try {
//       const { authorizationUrl } = await paymentApi.initialize();
//       window.location.assign(authorizationUrl);
//     } catch (err) {
//       setError(getErrorMessage(err));
//       setPaying(false);
//     }
//   };

//   if (!view) return error ? <Alert tone="error">{error}</Alert> : <Spinner />;

//   const issued = view.status === 'active' || view.status === 'expired';
//   const ready = Object.values(view.requirements).every(Boolean);

//   return (
//     <div className="space-y-8">
//       <div className="print:hidden">
//         <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Student ID card</h1>
//         <p className="mt-1.5 text-slate-500">
//           {issued ? 'Your verified student ID.' : 'Preview your card, then pay once to issue and activate it.'}
//         </p>
//       </div>

//       {error && <Alert tone="error">{error}</Alert>}
//       {view.status === 'expired' && <Alert tone="warning" title="This card has expired">Renewal is coming soon.</Alert>}
//       {view.status === 'awaiting_liveness' && (
//         <Alert tone="warning" title="Payment received. One step left">
//           We need a fresh face verification to activate your card. <Link to="/liveness" className="font-semibold underline">Verify your face</Link>
//         </Alert>
//       )}

//       <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,480px)_1fr]">
//         <div className="flex justify-center lg:justify-start">
//           <StudentIdCard data={view.card} preview={!issued} />
//         </div>

//         <div className="space-y-6 print:hidden">
//           {issued ? (
//             <Panel title="Card details">
//               <dl className="grid grid-cols-2 gap-5 text-sm">
//                 <div><dt className="text-slate-500">Status</dt><dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-emerald-700"><BadgeCheck className="size-4" />{view.status === 'active' ? 'Active' : 'Expired'}</dd></div>
//                 <div><dt className="text-slate-500">Issued</dt><dd className="mt-1 font-semibold">{formatDate(view.card.issuedAt)}</dd></div>
//                 <div><dt className="text-slate-500">Valid until</dt><dd className="mt-1 font-semibold">{formatDate(view.card.expiresAt)}</dd></div>
//                 <div><dt className="text-slate-500">Face verification</dt><dd className="mt-1 font-semibold">Matched to profile photo</dd></div>
//               </dl>
//               <Button variant="secondary" icon={Printer} className="mt-6" onClick={() => window.print()}>Print card</Button>
//             </Panel>
//           ) : (
//             <Panel title="Get your card" description="One payment issues and activates your verified student ID.">
//               <div className="flex items-baseline gap-2">
//                 <span className="text-4xl font-extrabold tracking-tight">{formatNaira(view.fee.amount)}</span>
//                 <span className="text-sm text-slate-500">one-time</span>
//               </div>

//               <ul className="mt-6 space-y-3">
//                 {REQUIREMENTS.map(({ key, label, to }) => {
//                   const done = view.requirements[key];
//                   return (
//                     <li key={key} className="flex items-center gap-3 text-sm">
//                       <span className={`grid size-6 place-items-center rounded-full ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
//                         {done ? <Check className="size-4" /> : <CircleDashed className="size-4" />}
//                       </span>
//                       <span className={done ? 'text-slate-500 line-through' : 'font-medium'}>{label}</span>
//                       {!done && <Link to={to} className="ml-auto font-semibold text-brand-600 hover:text-brand-700">Do this</Link>}
//                     </li>
//                   );
//                 })}
//               </ul>

//               <Button icon={CreditCard} loading={paying} disabled={!ready} onClick={pay} className="mt-7 w-full">
//                 Pay {formatNaira(view.fee.amount)} with Paystack
//               </Button>
//               <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
//                 <ShieldCheck className="size-3.5" />Secure payment by Paystack. Card details never touch our servers.
//               </p>
//             </Panel>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }


import { useEffect, useState } from 'react';
import { BadgeCheck, Check, CircleDashed, CreditCard, Printer, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../api/client.js';
import { cardApi, paymentApi } from '../api/services.js';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Panel from '../components/ui/Panel.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import StudentIdCard from '../components/StudentIdCard.jsx';
import { formatDate, formatNaira } from '../utils/format.js';

const REQUIREMENTS = [
  { key: 'profileComplete', label: 'Complete your profile', to: '/profile' },
  { key: 'photoUploaded', label: 'Upload a profile photo', to: '/profile' },
  { key: 'livenessPassed', label: 'Verify your face', to: '/liveness' },
];

export default function IdCard() {
  const [view, setView] = useState(null);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    cardApi.get().then(setView).catch((err) => setError(getErrorMessage(err)));
  }, []);

  const pay = async () => {
    setPaying(true);
    setError('');
    try {
      const { authorizationUrl } = await paymentApi.initialize();
      window.location.assign(authorizationUrl);
    } catch (err) {
      setError(getErrorMessage(err));
      setPaying(false);
    }
  };

  if (!view) return error ? <Alert tone="error">{error}</Alert> : <Spinner />;

  const issued = view.status === 'active' || view.status === 'expired';
  const suspended = view.status === 'suspended';
  const ready = Object.values(view.requirements).every(Boolean);

  return (
    <div className="space-y-8">
      <div className="print:hidden">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Student ID card</h1>
        <p className="mt-1.5 text-slate-500">
          {issued ? 'Your verified student ID.' : 'Preview your card, then pay once to issue and activate it.'}
        </p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {view.status === 'expired' && <Alert tone="warning" title="This card has expired">Renewal is coming soon.</Alert>}
      {view.status === 'awaiting_liveness' && (
        <Alert tone="warning" title="Payment received. One step left">
          We need a fresh face verification to activate your card. <Link to="/liveness" className="font-semibold underline">Verify your face</Link>
        </Alert>
      )}

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,480px)_1fr]">
        <div className="flex justify-center lg:justify-start">
          <StudentIdCard data={view.card} preview={!issued} />
        </div>

        <div className="space-y-6 print:hidden">
          {suspended ? (
            <Panel title="Card suspended" description="This card has been suspended by an administrator. Please contact support to resolve it. You do not need to pay again." />
          ) : issued ? (
            <Panel title="Card details">
              <dl className="grid grid-cols-2 gap-5 text-sm">
                <div><dt className="text-slate-500">Status</dt><dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-emerald-700"><BadgeCheck className="size-4" />{view.status === 'active' ? 'Active' : 'Expired'}</dd></div>
                <div><dt className="text-slate-500">Issued</dt><dd className="mt-1 font-semibold">{formatDate(view.card.issuedAt)}</dd></div>
                <div><dt className="text-slate-500">Valid until</dt><dd className="mt-1 font-semibold">{formatDate(view.card.expiresAt)}</dd></div>
                <div><dt className="text-slate-500">Face verification</dt><dd className="mt-1 font-semibold">Matched to profile photo</dd></div>
              </dl>
              <Button variant="secondary" icon={Printer} className="mt-6" onClick={() => window.print()}>Print card</Button>
            </Panel>
          ) : (
            <Panel title="Get your card" description="One payment issues and activates your verified student ID.">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight">{formatNaira(view.fee.amount)}</span>
                <span className="text-sm text-slate-500">one-time</span>
              </div>

              <ul className="mt-6 space-y-3">
                {REQUIREMENTS.map(({ key, label, to }) => {
                  const done = view.requirements[key];
                  return (
                    <li key={key} className="flex items-center gap-3 text-sm">
                      <span className={`grid size-6 place-items-center rounded-full ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                        {done ? <Check className="size-4" /> : <CircleDashed className="size-4" />}
                      </span>
                      <span className={done ? 'text-slate-500 line-through' : 'font-medium'}>{label}</span>
                      {!done && <Link to={to} className="ml-auto font-semibold text-brand-600 hover:text-brand-700">Do this</Link>}
                    </li>
                  );
                })}
              </ul>

              <Button icon={CreditCard} loading={paying} disabled={!ready} onClick={pay} className="mt-7 w-full">
                Pay {formatNaira(view.fee.amount)} with Paystack
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck className="size-3.5" />Secure payment by Paystack. Card details never touch our servers.
              </p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
