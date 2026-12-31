import { useState } from 'react';
import { Link } from 'react-router';
import { formatChange, formatPercent } from '../lib/money.js';
import { best, worst } from '../lib/portfolio.js';
import { PillButton } from './PillButton.jsx';

const COUNT = 3; // how many stocks to show

// The user's stocks with the largest profit or loss since they bought them.
export function BestAndWorst({ stocks }) {
  const [view, setView] = useState('best'); // 'best' or 'worst'
  const shown = view === 'best' ? best(stocks, COUNT) : worst(stocks, COUNT);

  return (
    <section aria-labelledby="best-heading" className="rounded-2xl border border-line bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="best-heading" className="font-medium">How your stocks are doing</h2>
        <div role="group" aria-label="Which stocks" className="flex gap-2">
          <PillButton pressed={view === 'best'} onClick={() => setView('best')}>
            Best
          </PillButton>
          <PillButton pressed={view === 'worst'} onClick={() => setView('worst')}>
            Worst
          </PillButton>
        </div>
      </div>

      {shown.length === 0 && (
        <p className="mt-5 text-muted">
          {view === 'best' ? 'None of your stocks is making a profit right now.' : 'None of your stocks is making a loss right now.'}
        </p>
      )}

      <ol aria-label={view === 'best' ? 'Best stocks' : 'Worst stocks'} className="mt-5 space-y-4">
        {shown.map(({ symbol, name, profit, profitShare }) => (
          <li key={symbol} className="flex items-baseline justify-between gap-4">
            <Link to={`/stocks/${encodeURIComponent(symbol)}`} className="min-w-0 truncate hover:underline">
              {name}
            </Link>
            <p className={`text-right tabular-nums ${profit > 0 ? 'text-up' : 'text-down'}`}>
              <span className="block font-serif text-2xl leading-none">{formatPercent(profitShare)}</span>
              <span className="mt-1 block text-sm">{formatChange(profit)}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
