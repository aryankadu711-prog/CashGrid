import { formatChange, formatPaise } from '../lib/money.js';

const add = (list, amountOf) => list.reduce((sum, item) => sum + amountOf(item), 0);

const card = 'rounded-2xl border border-line bg-card p-4 max-sm:border-0 max-sm:bg-transparent max-sm:p-0 sm:p-5';
const number = 'font-serif leading-none mt-3 text-2xl max-sm:mt-2 sm:text-4xl';

// What the user's cash and shares are worth together.
export function AccountSummary({ status, holdings, cashPaise, onRetry }) {
  const invested = add(holdings, (holding) => holding.investedPaise);
  const inStocks = add(holdings, (holding) => holding.quantity * holding.pricePaise);
  const profit = inStocks - invested;
  const profitColor = profit > 0 ? 'text-up' : profit < 0 ? 'text-down' : '';

  return (
    <section aria-labelledby="account-heading" className="grid grid-cols-2 gap-3 max-sm:gap-y-5 max-sm:rounded-2xl max-sm:border max-sm:border-line max-sm:bg-card max-sm:p-4 sm:grid-cols-3 sm:gap-4">
      {/* On phones all three share one card, and this one gets a row of its own. */}
      <div className={`col-span-2 sm:col-span-1 ${card}`}>
        <h2 id="account-heading" className="text-muted">Account value</h2>
        {status === 'loading' && <p role="status" className={number}>…</p>}
        {status === 'ready' && <p className="font-serif leading-none mt-3 text-4xl max-sm:mt-2 max-sm:text-5xl">{formatPaise(cashPaise + inStocks)}</p>}
        {status === 'error' && (
          <div role="alert" className="mt-2">
            <p>We could not load your account value.</p>
            <button type="button" onClick={onRetry} className="mt-1 font-medium text-link underline outline-link">
              Try again
            </button>
          </div>
        )}
      </div>

      <div className={card}>
        <h2 className="text-muted">Virtual cash</h2>
        <p className={number}>{formatPaise(cashPaise)}</p>
      </div>

      <div className={card}>
        <h2 className="text-muted">Profit or loss</h2>
        <p className={`${number} ${profitColor}`}>{status === 'ready' ? formatChange(profit) : '…'}</p>
      </div>
    </section>
  );
}
