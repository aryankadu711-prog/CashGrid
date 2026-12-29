import { formatPaise, formatPercent } from '../lib/money.js';

export function Price({ stock }) {
  const change = (stock.pricePaise - stock.previousClosePaise) / stock.previousClosePaise;
  // The + or - sign says the same as the color, for people who can't tell the colors apart.
  const color = change > 0 ? 'text-emerald-700' : change < 0 ? 'text-red-700' : 'text-slate-600';

  return (
    <span className="block text-right tabular-nums">
      <span className="block font-medium">{formatPaise(stock.pricePaise)}</span>
      <span className={`block text-sm ${color}`}>{formatPercent(change)}</span>
    </span>
  );
}
