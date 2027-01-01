import { Link } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { WaitingOrders } from '../components/WaitingOrders.jsx';
import { useApi } from '../hooks/useApi.js';
import { useOrderUpdates } from '../hooks/useOrderUpdates.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatPaise } from '../lib/money.js';

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export function Orders() {
  usePageTitle('Orders');
  const { status, data, refresh, reload } = useApi('/orders');
  useOrderUpdates(refresh);
  const orders = data?.orders ?? [];

  return (
    <>
      <PageTop>
        <h1 className="text-5xl sm:text-6xl">Orders</h1>
      </PageTop>

      <div className="mb-4">
        <PageCard>
          <WaitingOrders />
        </PageCard>
      </div>

      <PageCard>
        <h2 className="px-4 pt-5 font-medium sm:px-6">What you bought and sold</h2>
        <LoadStatus status={status} what="orders" onRetry={reload} />

        {status === 'ready' && orders.length === 0 && (
          <p className="p-6 text-muted">
            You haven’t placed any orders yet.{' '}
            <Link to="/dashboard" className="font-medium text-link underline">
              Find a stock to buy
            </Link>
          </p>
        )}

        {status === 'ready' && orders.length > 0 && (
          <ul className="px-4 sm:px-6">
            {orders.map((order) => (
              <li key={order.id} className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
                <span
                  className={`w-10 shrink-0 text-sm font-semibold ${
                    order.side === 'BUY' ? 'text-up' : 'text-down'
                  }`}
                >
                  {order.side === 'BUY' ? 'Buy' : 'Sell'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {order.symbol} <span className="text-sm font-normal text-muted">{order.exchange}</span>
                  </p>
                  <time dateTime={order.createdAt} className="text-sm text-muted">
                    {dateTime.format(new Date(order.createdAt))}
                  </time>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-medium">{formatPaise(order.quantity * order.pricePaise)}</p>
                  <p className="text-sm text-muted">
                    {order.quantity} × {formatPaise(order.pricePaise)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {status === 'ready' && orders.length === data.limit && (
          <p className="border-t border-line px-6 py-4 text-sm text-muted">Showing your latest {data.limit} orders.</p>
        )}
      </PageCard>
    </>
  );
}
