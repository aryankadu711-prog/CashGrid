import { formatPaise, formatPercent } from '../lib/money.js';

export function Price({ stock }) {
  const change = (stock.pricePaise - stock.previousClosePaise) / stock.previousClosePaise;
  // The + or - sign says the same as the color, for people who can't tell the colors apart.
  const color =
    change > 0
      ? 'bg-emerald-50 text-emerald-800'
      : change < 0
        ? 'bg-red-50 text-red-800'
        : 'bg-slate-100 text-slate-700';

  return (
    <span className="block text-right tabular-nums">
      <span className="block font-medium">{formatPaise(stock.pricePaise)}</span>
      <span className={`mt-0.5 inline-block rounded px-1.5 text-sm font-medium ${color}`}>{formatPercent(change)}</span>
    </span>
  );
}
