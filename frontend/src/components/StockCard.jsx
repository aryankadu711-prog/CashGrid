import { Link } from 'react-router';
import { formatPaise } from '../lib/money.js';
import { Change, changeOf } from './Change.jsx';
import { Sparkline } from './Sparkline.jsx';

// One stock on the Markets page. trend is its latest prices, oldest first.
// A card on larger screens. On phones it is a row: the name, the small line, and the price.
export function StockCard({ stock, trend }) {
  const { symbol, name, exchange, pricePaise } = stock;

  return (
    <Link
      to={`/stocks/${encodeURIComponent(symbol)}?exchange=${exchange}`}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card outline-offset-2 outline-link hover:bg-soft max-sm:grid max-sm:grid-cols-[1fr_4.5rem_6rem] max-sm:items-center max-sm:gap-x-3 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-4 max-sm:py-3"
    >
      <span className="p-4 max-sm:contents sm:p-5">
        <span className="block truncate font-medium">{name}</span>
        <span className="block text-sm text-muted max-sm:row-start-2">{symbol}</span>
        <span className="mt-4 block font-serif text-3xl leading-none max-sm:col-start-3 max-sm:row-start-1 max-sm:mt-0 max-sm:text-right max-sm:font-sans max-sm:text-base max-sm:font-medium max-sm:tabular-nums sm:text-4xl">{formatPaise(pricePaise)}</span>
        <span className="mt-2 block text-sm max-sm:col-start-3 max-sm:row-start-2 max-sm:mt-0 max-sm:text-right">
          <Change stock={stock} />
        </span>
      </span>
      {/* The line takes its color from the text color here. */}
      <span className={`mt-auto block max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 max-sm:mt-0 max-sm:[&_svg]:h-9 ${changeOf(stock) < 0 ? 'text-down' : 'text-up'}`}>
        <Sparkline prices={[...trend, pricePaise]} />
      </span>
    </Link>
  );
}
