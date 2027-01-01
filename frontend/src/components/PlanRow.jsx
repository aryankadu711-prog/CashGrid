import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { describePlan } from '../lib/pro.js';
import { ProBadge } from './ProBadge.jsx';

// The plan at the top of the Account page.
export function PlanRow() {
  const { user } = useAuth();
  const { data } = useApi('/pro');

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-4 sm:p-6">
      <div>
        <h2 className="flex items-center gap-3 font-medium">
          {user.isPro ? 'CashGrid Pro' : 'Free plan'} {user.isPro && <ProBadge />}
        </h2>
        <p className="mt-1 text-muted">
          {user.isPro ? data && describePlan(data) : 'Get chart tools, the Pro report and a bigger fresh start.'}
        </p>
      </div>
      <Link
        to="/pro"
        className={
          user.isPro
            ? 'rounded-lg border border-line px-4 py-2.5 font-medium outline-offset-2 outline-link hover:bg-soft'
            : 'rounded-lg bg-action px-4 py-2.5 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90'
        }
      >
        {user.isPro ? 'Manage plan' : 'Get Pro'}
      </Link>
    </div>
  );
}
