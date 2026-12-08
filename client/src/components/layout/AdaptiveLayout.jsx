import { useAuth } from '../../context/AuthContext.jsx';
import Spinner from '../ui/Spinner.jsx';
import AppLayout from './AppLayout.jsx';
import PublicLayout from './PublicLayout.jsx';

/** Pages that anyone can open: signed-in students see them inside the sidebar dashboard. */
export default function AdaptiveLayout() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner className="min-h-screen" />;
  return user ? <AppLayout /> : <PublicLayout />;
}
