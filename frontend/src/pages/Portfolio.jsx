import { useState } from 'react';
import { Link } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatChange, formatPaise, formatPercent } from '../lib/money.js';

const valueOf = (holding) => holding.quantity * holding.pricePaise;

function Profit({ invested, value }) {
  const profit = value - invested;
  const color = profit > 0 ? 'text-up' : profit < 0 ? 'text-down' : 'text-muted';
  return (
    <span className={color}>
      {formatChange(profit)} ({formatPercent(invested ? profit / invested : 0)})
    </span>
  );
}

export function Portfolio() {
  usePageTitle('Portfolio');
  const { status, data, refresh, reload } = useApi('/holdings');
  const [order, setOrder] = useState(null);
  const [done, setDone] = useState(null);

  const { withLivePrice } = usePrices();
  const holdings = (data?.holdings ?? []).map((holding) => withLivePrice(holding)) // at NSE prices;
  const invested = holdings.reduce((sum, holding) => sum + holding.investedPaise, 0);
  const value = holdings.reduce((sum, holding) => sum + valueOf(holding), 0);

  return (
    <>
      <PageTop>
        <OrderDone order={done} />
        <h1 className="text-5xl sm:text-6xl">Portfolio</h1>
        {status === 'ready' && holdings.length > 0 && (
          <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4 tabular-nums">
            <div>
              <dt className="text-sm text-muted">Current value</dt>
              <dd className="font-serif leading-none mt-1 text-3xl">{formatPaise(value)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Invested</dt>
              <dd className="font-serif leading-none mt-1 text-3xl">{formatPaise(invested)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Profit or loss</dt>
              <dd className="font-serif leading-none mt-1 text-3xl">
                {formatChange(value - invested)} ({formatPercent(invested ? (value - invested) / invested : 0)})
              </dd>
            </div>
          </dl>
        )}
      </PageTop>

      <PageCard>
        <LoadStatus status={status} what="holdings" onRetry={reload} />

        {status === 'ready' && holdings.length === 0 && (
          <p className="p-6 text-muted">
            You don’t own any stocks yet.{' '}
            <Link to="/dashboard" className="font-medium text-link underline">
              Find one to buy
            </Link>
          </p>
        )}

        {status === 'ready' && holdings.length > 0 && (
          <ul className="px-4 sm:px-6">
            {holdings.map((holding) => (
              <li
                key={holding.symbol}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-4 last:border-b-0"
              >
                <div className="min-w-0 flex-1">
                  <Link to={`/stocks/${holding.symbol}`} className="font-medium hover:underline">
                    {holding.symbol}
                  </Link>
                  <p className="text-sm text-muted tabular-nums">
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
                    className="rounded-lg bg-action px-3.5 py-1.5 text-sm font-semibold text-action-ink hover:opacity-90"
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrder({ stock: holding, side: 'SELL', owned: holding.quantity })}
                    aria-label={`Sell ${holding.symbol}`}
                    className="rounded-lg border border-down px-3.5 py-1.5 text-sm font-semibold text-down hover:bg-down-soft"
                  >
                    Sell
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PageCard>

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
