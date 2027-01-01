import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useOrderUpdates } from '../hooks/useOrderUpdates.js';
import { formatChange, formatPercent } from '../lib/money.js';
import { LoadStatus } from './LoadStatus.jsx';
import { PageCard } from './Page.jsx';
import { ProBadge } from './ProBadge.jsx';

const shortDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const colorOf = (amount) => (amount > 0 ? 'text-up' : amount < 0 ? 'text-down' : '');
const share = (number) => formatPercent(number).replace('+', '');

const big = 'mt-2 font-serif text-3xl leading-none';

// A deeper look at the user's trading, on the Analytics page. Others see what it is and where to get it.
export function ProReport() {
  const { user } = useAuth();
  return (
    <PageCard className="mt-4 p-4 sm:p-6">
      <section aria-labelledby="report-heading">
        <h2 id="report-heading" className="flex flex-wrap items-center gap-x-3 gap-y-1 font-serif text-3xl leading-tight">
          Your overall trading report <ProBadge />
        </h2>
        {user.isPro ? <Report /> : <Locked />}
      </section>
    </PageCard>
  );
}

function Locked() {
  return (
    <>
      <p className="mt-3 max-w-xl text-muted">
        How good is your trading, really? See your biggest fall, your best months, and which stocks made you money or cost you money.
      </p>
      <Link to="/pro" className="mt-5 inline-block rounded-lg bg-action px-5 py-3 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90">
        Get my report
      </Link>
    </>
  );
}

function Report() {
  const { status, data, refresh, reload } = useApi('/pro/report');
  useOrderUpdates(refresh);
  if (status !== 'ready') return <LoadStatus status={status} what="report" onRetry={reload} />;

  const { biggestFall, averageWinPaise, averageLossPaise, largest, cashShare, sectors, months, stocks } = data;
  return (
    <>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-4">
        <div>
          <dt className="text-sm text-muted">Biggest fall</dt>
          <dd className={big}>{share(biggestFall.share)}</dd>
          <dd className="mt-1 text-sm text-muted">
            {biggestFall.from ? `${shortDay.format(new Date(biggestFall.from))} to ${shortDay.format(new Date(biggestFall.to))}` : 'Your value never fell'}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Average win</dt>
          <dd className={`${big} ${colorOf(averageWinPaise)}`}>{averageWinPaise === null ? '–' : formatChange(averageWinPaise)}</dd>
          <dd className="mt-1 text-sm text-muted">for each sale with a profit</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Average loss</dt>
          <dd className={`${big} ${colorOf(averageLossPaise)}`}>{averageLossPaise === null ? '–' : formatChange(averageLossPaise)}</dd>
          <dd className="mt-1 text-sm text-muted">for each sale with a loss</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">In one stock</dt>
          <dd className={big}>{largest ? share(largest.share) : '–'}</dd>
          <dd className="mt-1 text-sm text-muted">{largest ? `of your money is in ${largest.symbol}` : 'You own no stocks now'}</dd>
        </div>
      </dl>

      <ul className="mt-7 list-disc space-y-1.5 pl-5 marker:text-gold">
        {makeNotes({ averageWinPaise, averageLossPaise, largest, cashShare, sectors }).map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>

      {months.length > 0 && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <ProfitTable
            title="Profit by month"
            rows={months.map((row) => ({ ...row, label: month.format(new Date(`${row.name}-01`)) }))}
          />
          <ProfitTable title="Profit by stock" rows={stocks.map((row) => ({ ...row, label: row.name }))} />
        </div>
      )}
    </>
  );
}

// Plain facts about the numbers. They describe, and give no advice on what to buy.
function makeNotes({ averageWinPaise, averageLossPaise, largest, cashShare, sectors }) {
  const notes = [`${share(Math.max(0, cashShare))} of your money is in cash, and your stocks are in ${sectors} ${sectors === 1 ? 'sector' : 'sectors'}.`];
  if (largest?.share > 0.4) notes.push(`A lot depends on ${largest.symbol}: if it falls by 10%, you lose about ${share(largest.share / 10)} of your money.`);
  if (averageWinPaise && averageLossPaise) {
    const times = (Math.max(averageWinPaise, -averageLossPaise) / Math.min(averageWinPaise, -averageLossPaise)).toFixed(1);
    const larger = averageWinPaise > -averageLossPaise ? 'win' : 'loss';
    notes.push(`Your average ${larger} is ${times} times as large as your average ${larger === 'win' ? 'loss' : 'win'}.`);
  }
  return notes;
}

function ProfitTable({ title, rows }) {
  return (
    <table className="w-full self-start text-left">
      <caption className="pb-2 text-left text-sm text-muted">{title}</caption>
      <thead className="sr-only">
        <tr><th scope="col">Name</th><th scope="col">Sales</th><th scope="col">Profit or loss</th></tr>
      </thead>
      <tbody>
        {rows.map(({ name, label, sales, profitPaise }) => (
          <tr key={name} className="border-t border-line">
            <th scope="row" className="py-3 font-medium">{label}</th>
            <td className="py-3 text-sm whitespace-nowrap text-muted">{sales} {sales === 1 ? 'sale' : 'sales'}</td>
            <td className={`py-3 text-right tabular-nums ${colorOf(profitPaise)}`}>{formatChange(profitPaise)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
