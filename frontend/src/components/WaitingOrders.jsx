import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useOrderUpdates } from '../hooks/useOrderUpdates.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/money.js';
import { describePlan, describeResult } from '../lib/waitingOrders.js';
import { LoadStatus } from './LoadStatus.jsx';

const names = { LIMIT: 'Limit', STOP: 'Stop-loss' };
const results = { DONE: 'Went through', CANCELLED: 'Cancelled', FAILED: 'Failed' };

// The orders that wait for a price, and below them the last ones that finished.
export function WaitingOrders() {
  const { sessionExpired } = useAuth();
  const { withLivePrice } = usePrices();
  const { status, data, refresh, reload } = useApi('/orders/waiting');
  const [cancelling, setCancelling] = useState([]); // the ids being cancelled
  const [error, setError] = useState('');
  useOrderUpdates(refresh);

  async function cancel(id) {
    setCancelling((ids) => [...ids, id]);
    setError('');
    try {
      await api(`/orders/waiting/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.message);
    }
    await refresh();
    setCancelling((ids) => ids.filter((item) => item !== id));
  }

  return (
    <section aria-labelledby="waiting-heading">
      <h2 id="waiting-heading" className="px-4 pt-5 font-medium sm:px-6">Waiting for your price</h2>
      <LoadStatus status={status} what="waiting orders" onRetry={reload} />
      {error && <p role="alert" className="mx-4 mt-3 rounded-lg bg-down-soft px-4 py-3 text-down sm:mx-6">{error}</p>}

      {status === 'ready' && (
        <>
          {data.waiting.length === 0 && (
            <p className="px-4 pt-2 pb-6 text-muted sm:px-6">
              Nothing is waiting. Choose <b className="font-medium text-ink">Limit</b> when you buy or sell, and CashGrid
              places the order when the price gets there.
            </p>
          )}

          <ul aria-labelledby="waiting-heading" className="px-4 sm:px-6">
            {data.waiting.map((order) => {
              const { pricePaise: now } = withLivePrice(order);
              return (
                <li key={order.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-4 last:border-b-0">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="font-medium">{describePlan(order)}</p>
                    <p className="text-sm text-muted tabular-nums">
                      {names[order.kind]} on {order.exchange}. Now {formatPaise(now)}, {formatPaise(Math.abs(now - order.pricePaise))} to go
                    </p>
                    {(order.stopPaise || order.targetPaise) && (
                      <p className="text-sm text-muted">
                        Then
                        {order.stopPaise && ` stop-loss at ${formatPaise(order.stopPaise)}`}
                        {order.stopPaise && order.targetPaise && ' and'}
                        {order.targetPaise && ` target at ${formatPaise(order.targetPaise)}`}
                      </p>
                    )}
                    {order.isPair && <p className="text-sm text-muted">Part of a pair: when one goes through, the other is cancelled</p>}
                  </div>
                  <button
                    type="button"
                    disabled={cancelling.includes(order.id)}
                    onClick={() => cancel(order.id)}
                    aria-label={`Cancel: ${describePlan(order)}`}
                    className="ml-auto rounded-lg border border-line px-3.5 py-1.5 text-sm font-semibold hover:bg-soft disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </li>
              );
            })}
          </ul>

          {data.finished.length > 0 && (
            <details className="border-t border-line">
              <summary className="cursor-pointer px-4 py-4 font-medium text-muted hover:text-ink sm:px-6">
                Finished and cancelled
              </summary>
              <ul className="px-4 pb-2 sm:px-6">
                {data.finished.map((order) => (
                  <li key={order.id} className="border-t border-line py-3">
                    <p className="text-sm text-muted">{results[order.status]}, {names[order.kind].toLowerCase()}</p>
                    <p>{order.status === 'DONE' ? describeResult(order) : `${describePlan(order)}. ${order.reason}.`}</p>
                    {order.status === 'DONE' && (
                      <Link to={`/stocks/${encodeURIComponent(order.symbol)}`} className="text-sm font-medium text-link underline">
                        See {order.symbol}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
