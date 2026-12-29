import { formatChange, formatPaise, formatPercent } from '../lib/money.js';

const add = (list, amountOf) => list.reduce((sum, item) => sum + amountOf(item), 0);

// The dark green panel: what the user's cash and shares are worth together.
export function AccountSummary({ status, holdings, cashPaise, onRetry }) {
  const invested = add(holdings, (holding) => holding.investedPaise);
  const inStocks = add(holdings, (holding) => holding.quantity * holding.pricePaise);
  const total = cashPaise + inStocks;
  const profit = inStocks - invested;
  const stockShare = total ? Math.round((inStocks / total) * 100) : 0; // out of 100

  return (
    <section
      aria-labelledby="account-heading"
      className="flex flex-col rounded-xl bg-brand-900 p-5 text-white shadow-sm sm:p-6 xl:col-span-2"
    >
      <h2 id="account-heading" className="font-medium text-brand-200">Account value</h2>

      {status === 'loading' && <p role="status" className="mt-2">Loading…</p>}

      {status === 'error' && (
        <div role="alert" className="mt-2">
          <p>We could not load your account value.</p>
          <button type="button" onClick={onRetry} className="mt-3 font-medium underline">
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && (
        <>
          <p className="mt-1 text-4xl xl:text-5xl font-semibold tracking-tight tabular-nums">{formatPaise(total)}</p>

          <div className="my-8 xl:my-auto xl:py-8">
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
              {stockShare > 0 && <div className="bg-mint" style={{ width: `${stockShare}%` }} />}
              <div className="flex-1 bg-marigold" />
            </div>
            <div className="mt-3 flex justify-between gap-4 text-sm">
              <p className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-mint" />
                Stocks {stockShare}%
              </p>
              <p className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-marigold" />
                Cash {100 - stockShare}%
              </p>
            </div>
          </div>

          {holdings.length === 0 ? (
            <p className="text-brand-200">
              You don’t own any stocks yet. Buy your first one from the list below.
            </p>
          ) : (
            <dl className="grid gap-4 border-t border-brand-800 pt-5 tabular-nums sm:grid-cols-2 xl:grid-cols-1">
              <div>
                <dt className="text-sm text-brand-200">Paid for your stocks</dt>
                <dd className="mt-0.5 text-lg font-semibold">{formatPaise(invested)}</dd>
              </div>
              <div>
                <dt className="text-sm text-brand-200">Profit or loss on them</dt>
                <dd className="mt-0.5 text-lg font-semibold">
                  {formatChange(profit)} ({formatPercent(invested ? profit / invested : 0)})
                </dd>
              </div>
            </dl>
          )}
        </>
      )}
    </section>
  );
}
