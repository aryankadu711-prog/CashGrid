import { Link } from 'react-router';
import { usePrices } from '../context/PricesContext.jsx';
import { formatPaise } from '../lib/money.js';
import { summarise } from '../lib/portfolio.js';
import { LoadStatus } from './LoadStatus.jsx';

// How the user's money is split between cash and stocks. account comes from useApi('/holdings').
export function Funds({ cashPaise, account }) {
  const { withLivePrice } = usePrices();
  const { value } = summarise((account.data?.holdings ?? []).map((holding) => withLivePrice(holding)));
  const total = cashPaise + value;

  return (
    <section aria-labelledby="funds-heading" className="h-full rounded-2xl border border-line bg-card p-4 sm:p-6">
      <h2 id="funds-heading" className="font-medium">Funds</h2>
      <LoadStatus status={account.status} what="funds" onRetry={account.reload} />
      {account.status === 'ready' && (
        <>
          <p className="mt-4 font-serif text-5xl leading-none">{formatPaise(total)}</p>
          <p className="mt-2 text-sm text-muted">Cash and stocks together</p>

          {/* The text below says the same, so screen readers skip the bar. */}
          <div aria-hidden="true" className="mt-6 flex h-2 gap-0.5 overflow-hidden rounded-full bg-picked">
            <div className="bg-link" style={{ width: `${total ? (cashPaise / total) * 100 : 0}%` }} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <dt className="flex items-center gap-2 text-sm text-muted">
                <span aria-hidden="true" className="size-2 rounded-full bg-link" /> Cash to spend
              </dt>
              <dd className="mt-1 font-serif text-2xl leading-none sm:text-3xl">{formatPaise(cashPaise)}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-sm text-muted">
                <span aria-hidden="true" className="size-2 rounded-full bg-field" /> In stocks
              </dt>
              <dd className="mt-1 font-serif text-2xl leading-none sm:text-3xl">{formatPaise(value)}</dd>
            </div>
          </dl>
          <Link to="/markets" className="mt-6 inline-block font-medium text-link underline">
            Find a stock to buy
          </Link>
        </>
      )}
    </section>
  );
}
