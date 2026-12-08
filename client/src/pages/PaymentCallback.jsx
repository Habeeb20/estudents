import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client.js';
import { paymentApi } from '../api/services.js';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function PaymentCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const started = useRef(false);
  const [state, setState] = useState({ phase: 'checking', message: '' });

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const reference = params.get('reference') ?? params.get('trxref');
    if (!reference) {
      setState({ phase: 'failed', message: 'No payment reference was found.' });
      return;
    }

    (async () => {
      try {
        const result = await paymentApi.verify(reference);
        if (result.cardIssued) {
          await refreshProfile();
          toast.success(result.cardStatus === 'active' ? 'Payment confirmed. Your card is active.' : 'Payment confirmed.');
          navigate('/id-card', { replace: true });
        } else {
          setState({
            phase: 'failed',
            message: result.status === 'pending'
              ? 'Your payment is still processing. Check your card again in a minute.'
              : 'The payment was not completed. You have not been charged.',
          });
        }
      } catch (err) {
        setState({ phase: 'failed', message: getErrorMessage(err) });
      }
    })();
  }, [params, navigate, refreshProfile]);

  if (state.phase === 'checking') return <Spinner label="Confirming your payment…" className="min-h-[60vh]" />;

  return (
    <div className="mx-auto max-w-md py-20 text-center">
      {state.phase === 'failed' ? <XCircle className="mx-auto size-14 text-rose-500" /> : <CheckCircle2 className="mx-auto size-14 text-emerald-500" />}
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight">Payment not confirmed</h1>
      <p className="mt-2 text-slate-500">{state.message}</p>
      <Link to="/id-card" className="mt-8 inline-block"><Button>Back to ID card</Button></Link>
    </div>
  );
}
