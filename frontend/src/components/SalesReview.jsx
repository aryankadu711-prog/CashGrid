import { useState } from 'react';
import { Link } from 'react-router';
import { formatChange, formatPercent } from '../lib/money.js';
import { best, worst } from '../lib/portfolio.js';
import { PillButton } from './PillButton.jsx';

const COUNT = 5; // how many sales to show
const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });

// The user's sales with the largest profit or loss.
export function SalesReview({ sales }) {
  const [view, setView] = useState('best'); // 'best' or 'worst'
  // best and worst look at profit and profitShare, so give the sales those names too.
  const list = sales.map((sale) => ({ ...sale, profit: sale.profitPaise }));
  const shown = view === 'best' ? best(list, COUNT) : worst(list, COUNT);

  return (
    <section aria-labelledby="sales-heading" className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="sales-heading" className="font-medium">Your sales</h2>
        {sales.length > 0 && (
          <div role="group" aria-label="Which sales" className="flex gap-2">
            <PillButton pressed={view === 'best'} onClick={() => setView('best')}>
              Best
            </PillButton>
            <PillButton pressed={view === 'worst'} onClick={() => setView('worst')}>
              Worst
            </PillButton>
          </div>
        )}
      </div>

      {sales.length === 0 && (
        <p className="mt-5 text-muted">
          You haven’t sold anything yet. After your first sale, you’ll see here if it made a profit.
        </p>
      )}
      {sales.length > 0 && shown.length === 0 && (
        <p className="mt-5 text-muted">
          {view === 'best' ? 'None of your sales made a profit.' : 'None of your sales made a loss.'}
        </p>
      )}

      <ol aria-label={view === 'best' ? 'Best sales' : 'Worst sales'} className="mt-2">
        {shown.map(({ id, symbol, name, quantity, soldAt, profit, profitShare }) => (
          <li key={id} className="flex items-center justify-between gap-4 border-b border-line py-4 last:border-b-0 last:pb-0">
            <div className="min-w-0">
              <Link to={`/stocks/${encodeURIComponent(symbol)}`} className="block truncate font-medium hover:underline">
                {name}
              </Link>
              <p className="text-sm text-muted">
                {quantity} sold on <time dateTime={soldAt}>{date.format(new Date(soldAt))}</time>
              </p>
            </div>
            <p className={`shrink-0 text-right tabular-nums ${profit > 0 ? 'text-up' : 'text-down'}`}>
              <span className="block font-serif text-2xl leading-none">{formatChange(profit)}</span>
              <span className="mt-1 block text-sm">{formatPercent(profitShare)}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
