import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { useApi } from '../hooks/useApi.js';
import { formatPaise } from '../lib/money.js';
import { Change } from './Change.jsx';
import { LoadStatus } from './LoadStatus.jsx';

// The chart library is large, so the browser downloads it after the rest of the page.
const StockChart = lazy(() => import('./StockChart.jsx').then((file) => ({ default: file.StockChart })));

// The chosen stock on the dashboard, with its chart.
export function StockPanel({ stock, isWatched, busy, onToggleWatch, onBuy }) {
  const { symbol, exchange } = stock;
  const { status, data, reload } = useApi(
    `/stocks/${encodeURIComponent(symbol)}/history?exchange=${exchange}`,
  );

  return (
    <section aria-label="Chosen stock" className="min-w-0 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-lg font-medium">{stock.name}</h2>
          <p className="font-serif leading-none mt-2 text-5xl sm:text-6xl">{formatPaise(stock.pricePaise)}</p>
          <p className="mt-2 flex flex-wrap gap-x-3 tabular-nums">
            <Change stock={stock} />
            <Link to={`/stocks/${encodeURIComponent(symbol)}?exchange=${exchange}`} className="text-link underline">
              More details
            </Link>
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onToggleWatch}
            disabled={busy}
            aria-label={`${isWatched ? 'Remove' : 'Add'} ${stock.symbol} ${isWatched ? 'from' : 'to'} watchlist`}
            title={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
            className="rounded-lg border border-line px-2.5 text-link outline-link hover:bg-soft disabled:opacity-50"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-5"
              fill={isWatched ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            >
              <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onBuy}
            aria-label={`Buy ${stock.symbol}`}
            className="rounded-lg bg-action px-6 py-2.5 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90"
          >
            Buy
          </button>
        </div>
      </div>

      {/* The fixed height stops the page from jumping while a chart loads. */}
      <div className="mt-5 h-72 sm:h-96">
        <LoadStatus status={status} what="chart" onRetry={reload} />
        {status === 'ready' && (
          <Suspense fallback={<LoadStatus status="loading" what="chart" />}>
            <StockChart points={data.points} pricePaise={stock.pricePaise} kind="line" />
          </Suspense>
        )}
      </div>
    </section>
  );
}
