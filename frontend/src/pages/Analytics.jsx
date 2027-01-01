import { Link } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { ProReport } from '../components/ProReport.jsx';
import { SalesReview } from '../components/SalesReview.jsx';
import { ValueChart } from '../components/ValueChart.jsx';
import { useApi } from '../hooks/useApi.js';
import { useOrderUpdates } from '../hooks/useOrderUpdates.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatChange, formatPaise, formatPercent } from '../lib/money.js';

const colorOf = (amount) => (amount > 0 ? 'text-up' : amount < 0 ? 'text-down' : '');

// One number with its name above it and a short explanation below.
function Fact({ label, note, color = '', children }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <dt className="text-muted">{label}</dt>
      <dd className={`mt-3 font-serif text-2xl leading-none sm:text-4xl ${color}`}>{children}</dd>
      <dd className="mt-2 text-sm text-muted">{note}</dd>
    </div>
  );
}

function Results({ data }) {
  const { startPaise, values, sales, salesProfitPaise, buys, mostTraded } = data;
  const all = values.map((value) => value.valuePaise);
  const change = all.at(-1) - startPaise;
  const winners = sales.filter((sale) => sale.profitPaise > 0).length;

  return (
    <>
      <PageCard>
        <section aria-labelledby="value-heading" className="p-4 sm:p-6">
          <h2 id="value-heading" className="font-medium">Your total value, day by day</h2>
          <p className="mt-3 font-serif text-5xl leading-none">{formatPaise(all.at(-1))}</p>
          <p className={`mt-2 ${colorOf(change)}`}>
            {formatChange(change)} ({formatPercent(change / startPaise)}) since you started with {formatPaise(startPaise)}
          </p>
          <div className="mt-6">
            <ValueChart values={values} />
          </div>
          {/* The same facts as text, for people who can't see the chart. */}
          <p className="mt-4 text-sm text-muted">
            Your cash and stocks together, at the end of each day since your first order. Highest{' '}
            {formatPaise(Math.max(...all))}, lowest {formatPaise(Math.min(...all))}.
          </p>
        </section>
      </PageCard>

      <dl className="mx-auto my-4 grid max-w-6xl grid-cols-2 gap-3 px-4 sm:gap-4 sm:px-8 lg:grid-cols-4">
        <Fact label="Profit or loss on sales" note="From stocks you have sold" color={colorOf(salesProfitPaise)}>
          {formatChange(salesProfitPaise)}
        </Fact>
        <Fact label="Sales with a profit" note={sales.length ? `${winners} of ${sales.length}` : 'No sales yet'}>
          {sales.length ? `${Math.round((winners / sales.length) * 100)}%` : '–'}
        </Fact>
        <Fact label="Orders" note={`${buys} to buy, ${sales.length} to sell`}>
          {buys + sales.length}
        </Fact>
        <Fact label="Traded most" note={`${mostTraded.orders} ${mostTraded.orders === 1 ? 'order' : 'orders'}`}>
          <Link to={`/stocks/${encodeURIComponent(mostTraded.symbol)}`} className="wrap-anywhere hover:underline">
            {mostTraded.symbol}
          </Link>
        </Fact>
      </dl>

      <PageCard>
        <SalesReview sales={sales} />
      </PageCard>

      <ProReport />
    </>
  );
}

export function Analytics() {
  usePageTitle('Analytics');
  const { status, data, refresh, reload } = useApi('/analytics');
  useOrderUpdates(refresh);
  const isReady = status === 'ready';

  return (
    <>
      <PageTop>
        <h1 className="text-5xl sm:text-6xl">Analytics</h1>
        <p className="mt-2 text-muted">How your trading has gone so far.</p>
      </PageTop>

      {!isReady && (
        <PageCard>
          <LoadStatus status={status} what="analytics" onRetry={reload} />
        </PageCard>
      )}

      {/* mostTraded is null until the first order. */}
      {isReady && !data.mostTraded && (
        <PageCard>
          <p className="p-6 text-muted">
            There is nothing to analyse yet.{' '}
            <Link to="/markets" className="font-medium text-link underline">
              Buy your first stock
            </Link>
          </p>
        </PageCard>
      )}
      {isReady && data.mostTraded && <Results data={data} />}
    </>
  );
}
