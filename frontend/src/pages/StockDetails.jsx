import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { AlertButton } from '../components/AlertButton.jsx';
import { ChartPanel } from '../components/ChartPanel.jsx';
import { ExchangeBar } from '../components/ExchangeSwitch.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { StockAnalysis } from '../components/StockAnalysis.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useExchange } from '../hooks/useExchange.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useStockPrices } from '../hooks/useStockPrices.js';
import { withLiveCandle } from '../lib/analysis.js';
import { formatChange, formatPaise, formatPercent } from '../lib/money.js';

// key makes React start fresh when the address changes to another stock.
export function StockDetails() {
  const { symbol } = useParams();
  return <Details key={symbol} symbol={symbol} />;
}

function Details({ symbol }) {
  usePageTitle(symbol);
  const [exchange, setExchange] = useExchange();
  const { stock: found, minutes, daily } = useStockPrices(symbol, exchange);
  const { withLivePrice } = usePrices();
  const [order, setOrder] = useState(null);
  const [done, setDone] = useState(null);

  if (!found) {
    return (
      <>
        <PageTop>
          <h1 className="text-4xl wrap-anywhere sm:text-5xl">{symbol}</h1>
        </PageTop>
        <PageCard>
          <LoadStatus status={minutes.status} what="stock" onRetry={minutes.reload} />
        </PageCard>
      </>
    );
  }

  const stock = withLivePrice({ ...found, exchange });
  const change = stock.pricePaise - stock.previousClosePaise;
  const points = minutes.data?.points ?? [];
  const all = [...points.map((point) => point.pricePaise), stock.pricePaise];

  return (
    <>
      <PageTop>
        <OrderDone order={done} />
        <Link to={`/dashboard?exchange=${exchange}`} className="font-medium text-link underline outline-link">
          All stocks
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h1 className="text-4xl sm:text-5xl">{stock.name}</h1>
            <p className="mt-1 text-muted">{stock.symbol}</p>
            <p className="font-serif leading-none mt-6 text-6xl max-sm:mt-3 max-sm:text-5xl sm:text-7xl">{formatPaise(stock.pricePaise)}</p>
            <p className={`mt-3 tabular-nums ${change > 0 ? 'text-up' : change < 0 ? 'text-down' : 'text-muted'}`}>
              {formatChange(change)} ({formatPercent(change / stock.previousClosePaise)}) since yesterday
            </p>
          </div>
          <div className="flex gap-2 max-sm:w-full">
            <AlertButton stock={stock} />
            <button
              type="button"
              onClick={() => setOrder({ stock, side: 'BUY' })}
              className="rounded-lg bg-action px-8 py-3 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90 max-sm:flex-1"
            >
              Buy
            </button>
          </div>
        </div>
      </PageTop>

      <PageCard>
        <ExchangeBar exchange={exchange} onChange={setExchange} />
        <section aria-labelledby="chart-heading" className="p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="chart-heading" className="text-xl font-semibold">Price history</h2>
            <Link
              to={`/compare?stocks=${encodeURIComponent(stock.symbol)}&exchange=${exchange}`}
              className="font-medium text-link underline outline-link"
            >
              Compare with another stock
            </Link>
          </div>
          <ChartPanel minutes={minutes} daily={daily} pricePaise={stock.pricePaise} />
          {/* The last day as text, also for people who can't see the chart. */}
          <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4 tabular-nums max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-3">
            <div>
              <dt className="text-sm text-muted">Highest in 1D</dt>
              <dd className="font-serif leading-none mt-1 text-2xl max-sm:text-xl">{formatPaise(Math.max(...all))}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Lowest in 1D</dt>
              <dd className="font-serif leading-none mt-1 text-2xl max-sm:text-xl">{formatPaise(Math.min(...all))}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Previous close</dt>
              <dd className="font-serif leading-none mt-1 text-2xl max-sm:text-xl">{formatPaise(stock.previousClosePaise)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="analysis-heading" className="border-t border-line p-4 sm:p-6">
          <h2 id="analysis-heading" className="mb-4 text-xl font-semibold">What the past shows</h2>
          <LoadStatus status={daily.status} what="analysis" onRetry={daily.reload} />
          {daily.status === 'ready' && (
            <StockAnalysis candles={withLiveCandle(daily.data.candles, stock.pricePaise)} />
          )}
        </section>
      </PageCard>

      {order && (
        <OrderDialog
          order={order}
          onClose={() => setOrder(null)}
          onDone={(finished) => {
            setDone(finished);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </>
  );
}
