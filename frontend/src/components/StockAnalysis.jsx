import { analyse, changeOver } from '../lib/analysis.js';
import { formatPaise, formatPercent } from '../lib/money.js';
import { ranges } from '../lib/ranges.js';

const trends = {
  up: 'The price is above its 50-day average, and that is above the 200-day average. Many people read this as a rising trend.',
  down: 'The price is below its 50-day average, and that is below the 200-day average. Many people read this as a falling trend.',
  mixed: 'The price and its 50-day and 200-day averages don’t agree, so there is no clear trend.',
};

const colorOf = (change) => (change > 0 ? 'text-up' : change < 0 ? 'text-down' : 'text-muted');

// What the past prices of a stock show. candles is one a day, oldest first, ending today.
export function StockAnalysis({ candles }) {
  const result = analyse(candles);
  if (!result) return <p className="text-muted">There are not enough past prices to analyse yet.</p>;

  const { trend, high, low, place, average50, average200, typicalMove } = result;

  return (
    <div className="space-y-8">
      <p className="max-w-2xl">{trends[trend]}</p>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        {ranges
          .filter(({ months }) => months)
          .map(({ name, months }) => {
            const change = changeOver(candles, months);
            return (
              <div key={name}>
                <dt className="text-sm text-muted">Change in {name}</dt>
                <dd className={`mt-1 font-serif text-3xl leading-none ${colorOf(change)}`}>{formatPercent(change)}</dd>
              </div>
            );
          })}
      </dl>

      <div>
        <h3 className="text-sm text-muted">Price in the past year</h3>
        {/* The dot sits between the lowest price on the left and the highest on the right. */}
        <div aria-hidden="true" className="relative mt-4 h-1.5 rounded-full bg-picked">
          <span
            className="absolute top-1/2 size-4 -translate-1/2 rounded-full bg-link ring-4 ring-card"
            style={{ left: `${Math.min(1, Math.max(0, place)) * 100}%` }}
          />
        </div>
        <div className="mt-4 flex justify-between gap-4 text-sm tabular-nums">
          <p>Lowest {formatPaise(low)}</p>
          <p>Highest {formatPaise(high)}</p>
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-5 max-sm:grid-cols-2 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-muted">50-day average</dt>
          <dd className="mt-1 font-serif text-2xl leading-none">{formatPaise(average50)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">200-day average</dt>
          <dd className="mt-1 font-serif text-2xl leading-none">{formatPaise(average200)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Usual move in a day</dt>
          <dd className="mt-1 font-serif text-2xl leading-none">{formatPercent(typicalMove).replace('+', '')}</dd>
        </div>
      </dl>

      <p className="max-w-2xl text-sm text-muted">
        These numbers describe simulated past prices. They can’t tell you what a price will do next.
      </p>
    </div>
  );
}
