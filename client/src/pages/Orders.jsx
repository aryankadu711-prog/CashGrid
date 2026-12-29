import { Link } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatPaise } from '../lib/money.js';

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export function Orders() {
  usePageTitle('Orders');
  const { status, data, reload } = useApi('/orders');
  const orders = data?.orders ?? [];

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Orders</h1>
      <LoadStatus status={status} what="orders" onRetry={reload} />

      {status === 'ready' && orders.length === 0 && (
        <p className="mt-4 text-slate-600">
          You haven’t placed any orders yet.{' '}
          <Link to="/dashboard" className="font-medium text-emerald-700 underline">
            Find a stock to buy
          </Link>
        </p>
      )}

      {status === 'ready' && orders.length > 0 && (
        <ul className="mt-6 border-t border-slate-200">
          {orders.map((order) => (
            <li key={order.id} className="flex items-center gap-4 border-b border-slate-200 py-4">
              <span
                className={`w-10 shrink-0 text-sm font-semibold ${
                  order.side === 'BUY' ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {order.side === 'BUY' ? 'Buy' : 'Sell'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{order.symbol}</p>
                <time dateTime={order.createdAt} className="text-sm text-slate-600">
                  {dateTime.format(new Date(order.createdAt))}
                </time>
              </div>
              <div className="text-right tabular-nums">
                <p className="font-medium">{formatPaise(order.quantity * order.pricePaise)}</p>
                <p className="text-sm text-slate-600">
                  {order.quantity} × {formatPaise(order.pricePaise)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {status === 'ready' && orders.length === data.limit && (
        <p className="mt-4 text-sm text-slate-600">Showing your latest {data.limit} orders.</p>
      )}
    </>
  );
}
