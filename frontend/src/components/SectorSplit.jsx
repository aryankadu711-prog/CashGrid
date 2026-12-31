import { formatPaise } from '../lib/money.js';
import { splitBySector } from '../lib/portfolio.js';

const percent = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 1 });

// How much of the user's money is in each sector, as one bar for each.
export function SectorSplit({ stocks }) {
  return (
    <section aria-labelledby="sector-heading" className="rounded-2xl border border-line bg-card p-4 sm:p-6">
      <h2 id="sector-heading" className="font-medium">Your money by sector</h2>
      <ul aria-labelledby="sector-heading" className="mt-5 space-y-4">
        {splitBySector(stocks).map(({ sector, value, share }) => (
          <li key={sector}>
            <div className="flex items-baseline justify-between gap-4 tabular-nums">
              <p>
                {sector} <span className="ml-1 text-sm text-muted">{formatPaise(value)}</span>
              </p>
              <p className="font-medium">{percent.format(share)}</p>
            </div>
            {/* The text above says the same, so screen readers skip the bar. */}
            <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-picked">
              <div className="h-full rounded-full bg-link" style={{ width: `${share * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
