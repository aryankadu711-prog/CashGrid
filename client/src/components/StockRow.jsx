import { Price } from './Price.jsx';

export function StockRow({ stock, action, onAction, busy }) {
  return (
    <li className="flex items-center gap-4 border-b border-slate-200 py-3">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{stock.symbol}</span>
        <span className="block truncate text-sm text-slate-600">{stock.name}</span>
      </span>
      <Price stock={stock} />
      <button
        type="button"
        onClick={onAction}
        disabled={busy}
        aria-label={`${action} ${stock.symbol} ${action === 'Add' ? 'to' : 'from'} watchlist`}
        className="w-20 shrink-0 rounded-lg border border-slate-300 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
      >
        {action}
      </button>
    </li>
  );
}
