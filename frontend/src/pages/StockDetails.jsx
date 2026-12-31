import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ExchangeBar } from '../components/ExchangeSwitch.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { StockChart } from '../components/StockChart.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useExchange } from '../hooks/useExchange.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatChange, formatPaise, formatPercent } from '../lib/money.js';

const chartKinds = [
  { kind: 'line', label: 'Line' },
  { kind: 'candles', label: 'Candles' },
];

// key makes React start fresh when the address changes to another stock.
export function StockDetails() {
  const { symbol } = useParams();
  return <Details key={symbol} symbol={symbol} />;
}

function Details({ symbol }) {
  usePageTitle(symbol);
  const [exchange, setExchange] = useExchange();
  const { status, data, reload } = useApi(
    `/stocks/${encodeURIComponent(symbol)}/history?exchange=${exchange}`,
  );
  const { withLivePrice } = usePrices();
  const [chartKind, setChartKind] = useState('line');
  const [order, setOrder] = useState(null);
  const [done, setDone] = useState(null);

  if (status !== 'ready') {
    return (
      <>
        <PageTop>
          <h1 className="text-4xl wrap-anywhere sm:text-5xl">{symbol}</h1>
        </PageTop>
        <PageCard>
          <LoadStatus status={status} what="stock" onRetry={reload} />
        </PageCard>
      </>
    );
  }

  const stock = withLivePrice({ ...data.stock, exchange });
  const change = stock.pricePaise - stock.previousClosePaise;
  const all = [...data.points.map((point) => point.pricePaise), stock.pricePaise];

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
            <p className="font-serif leading-none mt-6 text-6xl sm:text-7xl">{formatPaise(stock.pricePaise)}</p>
            <p className={`mt-3 tabular-nums ${change > 0 ? 'text-up' : change < 0 ? 'text-down' : 'text-muted'}`}>
              {formatChange(change)} ({formatPercent(change / stock.previousClosePaise)}) since yesterday
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOrder({ stock, side: 'BUY' })}
            className="rounded-lg bg-action px-8 py-3 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90"
          >
            Buy
          </button>
        </div>
      </PageTop>

      <PageCard>
        <ExchangeBar exchange={exchange} onChange={setExchange} />
        <section aria-labelledby="chart-heading" className="p-4 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="chart-heading" className="text-xl font-semibold">Price history</h2>
            <div role="group" aria-label="Chart type" className="flex gap-2">
              {chartKinds.map(({ kind, label }) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={chartKind === kind}
                  onClick={() => setChartKind(kind)}
                  className="rounded-full border border-line px-3 py-1 text-sm font-medium outline-offset-2 outline-link hover:bg-soft aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-action-ink"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {/* After a switch between NSE and BSE, wait for the prices of the new exchange. */}
          {data.exchange === exchange ? (
            <StockChart points={data.points} pricePaise={stock.pricePaise} kind={chartKind} />
          ) : (
            <div className="h-72 sm:h-96">
              <LoadStatus status="loading" what="chart" />
            </div>
          )}
          {chartKind === 'candles' && (
            <p className="mt-2 text-sm text-muted">
              Each candle is 15 minutes. Blue means the price rose, red means it fell. The thin lines
              show the highest and lowest price.
            </p>
          )}
          {/* The same facts as text, for people who can't see the chart. */}
          <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4 tabular-nums">
            <div>
              <dt className="text-sm text-muted">Highest</dt>
              <dd className="font-serif leading-none mt-1 text-2xl">{formatPaise(Math.max(...all))}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Lowest</dt>
              <dd className="font-serif leading-none mt-1 text-2xl">{formatPaise(Math.min(...all))}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Previous close</dt>
              <dd className="font-serif leading-none mt-1 text-2xl">{formatPaise(stock.previousClosePaise)}</dd>
            </div>
          </dl>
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
