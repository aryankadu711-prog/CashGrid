import { formatChange, formatPaise } from '../lib/money.js';

const add = (list, amountOf) => list.reduce((sum, item) => sum + amountOf(item), 0);

// What the user's cash and shares are worth together.
export function AccountSummary({ status, holdings, cashPaise, onRetry }) {
  const invested = add(holdings, (holding) => holding.investedPaise);
  const inStocks = add(holdings, (holding) => holding.quantity * holding.pricePaise);

  return (
    <section
      aria-labelledby="account-heading"
      className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pb-4 tabular-nums"
    >
      <div>
        <h1 id="account-heading">Account value</h1>
        {status === 'loading' && <p role="status" className="text-4xl sm:text-6xl">…</p>}
        {status === 'ready' && (
          <p className="text-4xl font-bold tracking-tight sm:text-6xl">{formatPaise(cashPaise + inStocks)}</p>
        )}
        {status === 'error' && (
          <div role="alert" className="mt-1">
            We could not load your account value.{' '}
            <button type="button" onClick={onRetry} className="font-medium underline outline-white">
              Try again
            </button>
          </div>
        )}
      </div>

      <dl className="flex gap-10 sm:text-right">
        <div>
          <dt>Virtual cash</dt>
          <dd className="text-xl font-semibold">{formatPaise(cashPaise)}</dd>
        </div>
        {status === 'ready' && (
          <div>
            <dt>Profit or loss</dt>
            <dd className="text-xl font-semibold">{formatChange(inStocks - invested)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
