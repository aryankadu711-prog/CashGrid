import { Link } from 'react-router';
import { formatPaise } from '../lib/money.js';
import { Change, changeOf } from './Change.jsx';
import { Sparkline } from './Sparkline.jsx';

// One stock on the Markets page. trend is its latest prices, oldest first.
export function StockCard({ stock, trend }) {
  const { symbol, name, exchange, pricePaise } = stock;

  return (
    <Link
      to={`/stocks/${encodeURIComponent(symbol)}?exchange=${exchange}`}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card outline-offset-2 outline-link hover:bg-soft"
    >
      <span className="p-4 sm:p-5">
        <span className="block truncate font-medium">{name}</span>
        <span className="block text-sm text-muted">{symbol}</span>
        <span className="mt-4 block font-serif text-3xl leading-none sm:text-4xl">{formatPaise(pricePaise)}</span>
        <span className="mt-2 block text-sm">
          <Change stock={stock} />
        </span>
      </span>
      {/* The line takes its color from the text color here. */}
      <span className={`mt-auto block ${changeOf(stock) < 0 ? 'text-down' : 'text-up'}`}>
        <Sparkline prices={[...trend, pricePaise]} />
      </span>
    </Link>
  );
}
