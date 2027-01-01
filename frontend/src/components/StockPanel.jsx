import { Link } from 'react-router';
import { useStockPrices } from '../hooks/useStockPrices.js';
import { formatPaise } from '../lib/money.js';
import { AlertButton } from './AlertButton.jsx';
import { Change } from './Change.jsx';
import { ChartPanel } from './ChartPanel.jsx';
import { WatchButton } from './WatchButton.jsx';

// The chosen stock on the dashboard, with its chart.
export function StockPanel({ stock, market, onBuy }) {
  const { symbol, exchange } = stock;
  const { minutes, daily } = useStockPrices(symbol, exchange);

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

        <div className="flex gap-2 max-sm:w-full">
          <WatchButton symbol={symbol} market={market} />
          <AlertButton stock={stock} />
          <button
            type="button"
            onClick={onBuy}
            aria-label={`Buy ${stock.symbol}`}
            className="rounded-lg bg-action px-6 py-2.5 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90 max-sm:flex-1"
          >
            Buy
          </button>
        </div>
      </div>

      <div className="mt-6 max-sm:mt-4">
        <ChartPanel minutes={minutes} daily={daily} pricePaise={stock.pricePaise} />
      </div>
    </section>
  );
}
