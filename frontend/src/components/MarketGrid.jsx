import { Link } from 'react-router';
import { formatPercent } from '../lib/money.js';

const changeOf = (stock) => (stock.pricePaise - stock.previousClosePaise) / stock.previousClosePaise;

// Green for a rise, red for a fall. The bigger the move, the stronger the color.
function tileColor(change) {
  if (change >= 0.01) return 'bg-emerald-700 text-white';
  if (change > 0) return 'bg-emerald-200 text-emerald-950';
  if (change <= -0.01) return 'bg-red-700 text-white';
  if (change < 0) return 'bg-red-200 text-red-950';
  return 'bg-slate-200 text-slate-900';
}

// One tile for each stock, so the whole market can be read at a glance.
export function MarketGrid({ stocks }) {
  const up = stocks.filter((stock) => changeOf(stock) > 0).length;
  const down = stocks.filter((stock) => changeOf(stock) < 0).length;
  const same = stocks.length - up - down;

  return (
    <section aria-labelledby="market-heading" className="rounded-xl bg-white p-4 shadow-sm sm:p-5 xl:col-span-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="market-heading" className="text-xl font-semibold">Practice market</h2>
        <p className="text-sm text-slate-600">
          {up} up, {down} down{same > 0 && `, ${same} unchanged`}
        </p>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-1 sm:grid-cols-5">
        {stocks.map((stock) => {
          const change = changeOf(stock);
          return (
            <li key={stock.symbol} className="min-w-0">
              <Link
                to={`/stocks/${stock.symbol}`}
                title={stock.name}
                className={`block rounded-md px-1.5 py-2 sm:px-2.5 outline-offset-2 hover:ring-2 hover:ring-brand-950 ${tileColor(change)}`}
              >
                <span className="block truncate text-xs font-semibold">{stock.symbol}</span>
                <span className="block text-sm tabular-nums">{formatPercent(change)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-slate-600">Change since yesterday. Strong colors mean a move of 1% or more.</p>
    </section>
  );
}
