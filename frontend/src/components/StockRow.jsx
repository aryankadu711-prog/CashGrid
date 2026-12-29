import { Link } from 'react-router';
import { Price } from './Price.jsx';

export function StockRow({ stock, isWatched, onToggleWatch, onBuy, busy }) {
  return (
    <li className="flex items-center gap-3 border-b border-slate-200 py-3">
      <button
        type="button"
        onClick={onToggleWatch}
        disabled={busy}
        aria-label={`${isWatched ? 'Remove' : 'Add'} ${stock.symbol} ${isWatched ? 'from' : 'to'} watchlist`}
        title={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
        className="-ml-2 shrink-0 rounded-lg p-2 text-emerald-700 hover:bg-slate-100 disabled:opacity-50"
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
      <span className="min-w-0 flex-1">
        <Link to={`/stocks/${stock.symbol}`} className="block truncate font-medium hover:underline">
          {stock.symbol}
        </Link>
        <span className="block truncate text-sm text-slate-600">{stock.name}</span>
      </span>
      <Price stock={stock} />
      <button
        type="button"
        onClick={onBuy}
        aria-label={`Buy ${stock.symbol}`}
        className="shrink-0 rounded-lg border border-emerald-700 px-3 py-1.5 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
      >
        Buy
      </button>
    </li>
  );
}
