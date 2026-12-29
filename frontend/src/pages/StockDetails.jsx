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
          <h1 className="text-4xl font-semibold tracking-tight wrap-anywhere">{symbol}</h1>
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
        <Link to={`/dashboard?exchange=${exchange}`} className="font-medium underline outline-white">
          All stocks
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">{stock.name}</h1>
            <p className="mt-1">{stock.symbol}</p>
            <p className="mt-4 text-3xl font-semibold tabular-nums">{formatPaise(stock.pricePaise)}</p>
            <p className="mt-1 tabular-nums">
              {formatChange(change)} ({formatPercent(change / stock.previousClosePaise)}) since yesterday
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOrder({ stock, side: 'BUY' })}
            className="rounded-lg bg-action px-6 py-2.5 font-semibold text-action-ink hover:brightness-95"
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
            <div role="group" aria-label="Chart type" className="flex rounded-lg border border-line p-0.5">
              {chartKinds.map(({ kind, label }) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={chartKind === kind}
                  onClick={() => setChartKind(kind)}
                  className={`rounded-md px-3 py-1 text-sm font-medium ${
                    chartKind === kind ? 'bg-picked text-ink' : 'text-muted hover:bg-soft'
                  }`}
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
              Each candle is 15 minutes. Green means the price rose, red means it fell. The thin lines
              show the highest and lowest price.
            </p>
          )}
          {/* The same facts as text, for people who can't see the chart. */}
          <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4 tabular-nums">
            <div>
              <dt className="text-sm text-muted">Highest</dt>
              <dd className="font-semibold">{formatPaise(Math.max(...all))}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Lowest</dt>
              <dd className="font-semibold">{formatPaise(Math.min(...all))}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Previous close</dt>
              <dd className="font-semibold">{formatPaise(stock.previousClosePaise)}</dd>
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
