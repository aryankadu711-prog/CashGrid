import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { StockChart } from '../components/StockChart.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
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
  const { status, data, reload } = useApi(`/stocks/${encodeURIComponent(symbol)}/history`);
  const { withLivePrice } = usePrices();
  const [chartKind, setChartKind] = useState('line');
  const [order, setOrder] = useState(null);
  const [done, setDone] = useState(null);

  if (status !== 'ready') {
    return (
      <>
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{symbol}</h1>
        <LoadStatus status={status} what="stock" onRetry={reload} />
      </>
    );
  }

  const stock = withLivePrice(data.stock);
  const change = stock.pricePaise - stock.previousClosePaise;
  const color = change > 0 ? 'text-emerald-700' : change < 0 ? 'text-red-700' : 'text-slate-600';
  const all = [...data.points.map((point) => point.pricePaise), stock.pricePaise];

  return (
    <>
      <OrderDone order={done} />
      <Link to="/dashboard" className="font-medium text-emerald-700 underline">
        All stocks
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{stock.name}</h1>
          <p className="mt-1 text-slate-600">{stock.symbol}</p>
          <p className="mt-4 text-3xl font-semibold tabular-nums">{formatPaise(stock.pricePaise)}</p>
          <p className={`mt-1 tabular-nums ${color}`}>
            {formatChange(change)} ({formatPercent(change / stock.previousClosePaise)}) since yesterday
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOrder({ stock, side: 'BUY' })}
          className="rounded-lg bg-emerald-700 px-6 py-2.5 font-medium text-white hover:bg-emerald-800"
        >
          Buy
        </button>
      </div>

      <section aria-labelledby="chart-heading" className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="chart-heading" className="text-xl font-semibold">Price history</h2>
          <div role="group" aria-label="Chart type" className="flex rounded-lg border border-slate-300 p-0.5">
            {chartKinds.map(({ kind, label }) => (
              <button
                key={kind}
                type="button"
                aria-pressed={chartKind === kind}
                onClick={() => setChartKind(kind)}
                className={`rounded-md px-3 py-1 text-sm font-medium ${
                  chartKind === kind ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <StockChart points={data.points} pricePaise={stock.pricePaise} kind={chartKind} />
        {chartKind === 'candles' && (
          <p className="mt-2 text-sm text-slate-600">
            Each candle is 15 minutes. Green means the price rose, red means it fell. The thin lines
            show the highest and lowest price.
          </p>
        )}
        {/* The same facts as text, for people who can't see the chart. */}
        <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4 tabular-nums">
          <div>
            <dt className="text-sm text-slate-600">Highest</dt>
            <dd className="font-semibold">{formatPaise(Math.max(...all))}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Lowest</dt>
            <dd className="font-semibold">{formatPaise(Math.min(...all))}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">Previous close</dt>
            <dd className="font-semibold">{formatPaise(stock.previousClosePaise)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-slate-600">Prices are simulated and are not real market prices.</p>
      </section>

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
