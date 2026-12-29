import { Link } from 'react-router';
import { Price } from './Price.jsx';

export function StockRow({ stock, isWatched, onToggleWatch, onBuy, busy }) {
  return (
    <li className="flex items-center gap-2 border-t border-slate-200 px-4 py-3 first:border-t-0 hover:bg-slate-50 sm:gap-3 sm:px-5">
      <button
        type="button"
        onClick={onToggleWatch}
        disabled={busy}
        aria-label={`${isWatched ? 'Remove' : 'Add'} ${stock.symbol} ${isWatched ? 'from' : 'to'} watchlist`}
        title={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
        className="-ml-2 shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`size-5 ${isWatched ? 'text-marigold' : ''}`}
          fill={isWatched ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        >
          <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z" />
        </svg>
      </button>
      <span className="min-w-0 flex-1">
        <Link to={`/stocks/${stock.symbol}`} className="block truncate font-semibold hover:underline">
          {stock.symbol}
        </Link>
        <span className="block truncate text-sm text-slate-600">{stock.name}</span>
      </span>
      <Price stock={stock} />
      <button
        type="button"
        onClick={onBuy}
        aria-label={`Buy ${stock.symbol}`}
        className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800"
      >
        Buy
      </button>
    </li>
  );
}
