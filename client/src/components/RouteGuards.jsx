import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

// <Outlet /> is where the page inside the guard appears.
// The guards are only for convenience. The server does the real check on every request.

export function MembersOnly() {
  const { status, user, checkSession } = useAuth();

  if (status === 'loading') {
    return <p role="status" className="p-6 text-slate-600">Loading…</p>;
  }
  if (status === 'error') {
    return (
      <div role="alert" className="p-6 text-slate-700">
        <p>We could not load your account.</p>
        <button type="button" onClick={checkSession} className="mt-3 font-medium text-emerald-700 underline">
          Try again
        </button>
      </div>
    );
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export function VisitorsOnly() {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
