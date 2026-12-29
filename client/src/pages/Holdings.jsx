import { useState } from 'react';
import { Link } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatChange, formatPaise, formatPercent } from '../lib/money.js';

const valueOf = (holding) => holding.quantity * holding.pricePaise;

function Profit({ invested, value }) {
  const profit = value - invested;
  const color = profit > 0 ? 'text-emerald-700' : profit < 0 ? 'text-red-700' : 'text-slate-600';
  return (
    <span className={color}>
      {formatChange(profit)} ({formatPercent(invested ? profit / invested : 0)})
    </span>
  );
}

export function Holdings() {
  usePageTitle('Holdings');
  const { status, data, refresh, reload } = useApi('/holdings');
  const [order, setOrder] = useState(null);
  const [done, setDone] = useState(null);

  const { withLivePrice } = usePrices();
  const holdings = (data?.holdings ?? []).map(withLivePrice);
  const invested = holdings.reduce((sum, holding) => sum + holding.investedPaise, 0);
  const value = holdings.reduce((sum, holding) => sum + valueOf(holding), 0);

  return (
    <>
      <OrderDone order={done} />
      <h1 className="text-3xl font-semibold tracking-tight">Holdings</h1>
      <LoadStatus status={status} what="holdings" onRetry={reload} />

      {status === 'ready' && holdings.length === 0 && (
        <p className="mt-4 text-slate-600">
          You don’t own any stocks yet.{' '}
          <Link to="/dashboard" className="font-medium text-emerald-700 underline">
            Find one to buy
          </Link>
        </p>
      )}

      {status === 'ready' && holdings.length > 0 && (
        <>
          <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4 tabular-nums">
            <div>
              <dt className="text-sm text-slate-600">Current value</dt>
              <dd className="mt-0.5 text-xl font-semibold">{formatPaise(value)}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-600">Invested</dt>
              <dd className="mt-0.5 text-xl font-semibold">{formatPaise(invested)}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-600">Profit or loss</dt>
              <dd className="mt-0.5 text-xl font-semibold">
                <Profit invested={invested} value={value} />
              </dd>
            </div>
          </dl>

          <ul className="mt-6 border-t border-slate-200">
            {holdings.map((holding) => (
              <li
                key={holding.symbol}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-slate-200 py-4"
              >
                <div className="min-w-0 flex-1">
                  <Link to={`/stocks/${holding.symbol}`} className="font-medium hover:underline">
                    {holding.symbol}
                  </Link>
                  <p className="text-sm text-slate-600 tabular-nums">
                    {holding.quantity} at {formatPaise(holding.investedPaise / holding.quantity)} average
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-medium">{formatPaise(valueOf(holding))}</p>
                  <p className="text-sm">
                    <Profit invested={holding.investedPaise} value={valueOf(holding)} />
                  </p>
                </div>
                <div className="flex w-full justify-end gap-2 sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setOrder({ stock: holding, side: 'BUY' })}
                    aria-label={`Buy ${holding.symbol}`}
                    className="rounded-lg border border-emerald-700 px-3 py-1.5 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrder({ stock: holding, side: 'SELL', owned: holding.quantity })}
                    aria-label={`Sell ${holding.symbol}`}
                    className="rounded-lg border border-red-700 px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-50"
                  >
                    Sell
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {order && (
        <OrderDialog
          order={order}
          onClose={() => setOrder(null)}
          onDone={(finished) => {
            setDone(finished);
            window.scrollTo(0, 0);
            refresh();
          }}
        />
      )}
    </>
  );
}
