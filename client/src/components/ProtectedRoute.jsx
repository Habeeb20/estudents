// import { Navigate, Outlet, useLocation } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext.jsx';
// import Spinner from './ui/Spinner.jsx';

// export function ProtectedRoute() {
//   const { user, loading } = useAuth();
//   const location = useLocation();
//   if (loading) return <Spinner className="min-h-screen" />;
//   if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
//   return <Outlet />;
// }

// export function PublicOnlyRoute() {
//   const { user, loading } = useAuth();
//   if (loading) return <Spinner className="min-h-screen" />;
//   if (user) return <Navigate to="/dashboard" replace />;
//   return <Outlet />;
// }


import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './ui/Spinner.jsx';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner className="min-h-screen" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner className="min-h-screen" />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return <Outlet />;
}

/** The API enforces the role too. This only keeps non-admins from seeing an empty shell. */
export function AdminRoute() {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner className="min-h-screen" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

export function AgentRoute() {
  const { user, isAgent, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner className="min-h-screen" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAgent) return <Navigate to="/earn" replace />;
  return <Outlet />;
}
