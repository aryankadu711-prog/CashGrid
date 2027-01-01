import { NavLink } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { BellIcon } from './BellIcon.jsx';
import { ProBadge } from './ProBadge.jsx';

// The way to the Alerts page, with the number of alerts that went off since the last visit.
// Phones show only the bell, because the menu at the bottom is full.
export function AlertsLink() {
  const { user } = useAuth();
  const { newAlerts } = usePrices();
  return (
    <NavLink
      to="/alerts"
      aria-label={newAlerts > 0 ? `Alerts, ${newAlerts} new` : 'Alerts'}
      className="group relative ml-auto flex items-center gap-3 rounded-lg p-2 font-medium text-muted outline-link hover:text-ink aria-[current=page]:text-ink lg:mt-1 lg:ml-0 lg:px-3 lg:py-2.5 lg:hover:bg-soft lg:aria-[current=page]:bg-picked"
    >
      <span className="group-aria-[current=page]:text-link"><BellIcon /></span>
      <span className="hidden lg:inline">Alerts</span>
      {!user.isPro && newAlerts === 0 && <span className="hidden lg:ml-auto lg:block"><ProBadge /></span>}
      {newAlerts > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-action px-1 text-xs font-semibold text-action-ink tabular-nums lg:static lg:ml-auto">
          {newAlerts}
        </span>
      )}
    </NavLink>
  );
}
