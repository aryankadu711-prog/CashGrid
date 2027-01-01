import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ExchangeBar } from '../components/ExchangeSwitch.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { PillButton } from '../components/PillButton.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useManyCandles } from '../hooks/useManyCandles.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { withLiveCandle } from '../lib/analysis.js';
import { compareStocks, readChoice } from '../lib/compare.js';
import { formatPaise, formatPercent } from '../lib/money.js';
import { ranges } from '../lib/ranges.js';

// The chart library is large, so the browser downloads it after the rest of the page.
const CompareChart = lazy(() =>
  import('../components/CompareChart.jsx').then((file) => ({ default: file.CompareChart })),
);

const longRanges = ranges.filter(({ months }) => months); // without 1D
const periodNames = { '1M': 'the last month', '6M': 'the last 6 months', '1Y': 'the last year', '5Y': 'the last 5 years' };
const labels = ['First stock', 'Second stock', 'Third stock'];
// Tailwind only makes classes that it finds written out in full.
const dots = ['bg-series-1', 'bg-series-2', 'bg-series-3'];
const showDay = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });

export function Compare() {
  usePageTitle('Compare stocks');
  const { status, data, reload } = useApi('/stocks');

  return (
    <>
      <PageTop>
        <Link to="/markets" className="font-medium text-link underline outline-link max-sm:hidden">All markets</Link>
        <h1 className="mt-4 text-5xl max-sm:mt-0 sm:text-6xl">Compare stocks</h1>
        <p className="mt-2 text-muted">See which one grew more, whatever their prices are.</p>
      </PageTop>
      <PageCard>
        <LoadStatus status={status} what="stocks" onRetry={reload} />
        {status === 'ready' && <Comparison stocks={data.stocks} />}
      </PageCard>
    </>
  );
}

function Comparison({ stocks }) {
  // The choice lives in the address, such as ?stocks=TCS,INFY, so it survives a refresh and can be shared.
  const [params, setParams] = useSearchParams();
  const exchange = params.get('exchange') === 'BSE' ? 'BSE' : 'NSE';
  const chosen = readChoice(params.get('stocks'), stocks.map(({ symbol }) => symbol));
  const [range, setRange] = useState('1Y');
  const [hovered, setHovered] = useState(null); // the day under the pointer
  const { withLivePrice } = usePrices();
  const past = useManyCandles(chosen, exchange);

  const change = (news) =>
    setParams({ stocks: chosen.join(), exchange, ...news }, { replace: true, preventScrollReset: true });

  function choose(place, symbol) {
    const next = [...chosen];
    next[place] = symbol; // '' removes the third one
    change({ stocks: next.filter(Boolean).join() });
  }

  const nameOf = (symbol) => stocks.find((stock) => stock.symbol === symbol).name;
  const live = chosen.map((symbol) => withLivePrice({ ...stocks.find((stock) => stock.symbol === symbol), exchange }).pricePaise);
  const { months } = longRanges.find(({ name }) => name === range);

  // Only works it out again when a price or the choice has changed, not when the pointer moves.
  const inputs = JSON.stringify([chosen, exchange, live, months, past.status]);
  const lines = useMemo(
    () =>
      past.stocks &&
      compareStocks(past.stocks.map(({ symbol, candles }, i) => ({ symbol, candles: withLiveCandle(candles, live[i]) })), months),
    [inputs], // the text stands for everything used above
  );

  return (
    <>
      <ExchangeBar exchange={exchange} onChange={(name) => change({ exchange: name })} />
      <div className="p-4 sm:p-6">
        <div className="grid gap-4 max-sm:gap-2.5 sm:grid-cols-3">
          {labels.map((label, place) => (
            <div key={label} className="max-sm:flex max-sm:items-center max-sm:gap-3">
              <label htmlFor={`stock-${place}`} className="flex items-center gap-2 font-medium">
                <span aria-hidden="true" className={`size-3 rounded-full ${dots[place]}`} />
                {/* On phones only the dot shows. Screen readers still get the words. */}
                <span className="max-sm:sr-only">{label}</span>
              </label>
              <select
                id={`stock-${place}`}
                value={chosen[place] ?? ''}
                onChange={(event) => choose(place, event.target.value)}
                className="mt-1.5 block w-full max-sm:mt-0 max-sm:min-w-0 max-sm:flex-1 rounded-lg border border-field bg-card px-3 py-2.5 focus:outline-2 focus:outline-offset-1 focus:outline-link"
              >
                {place === 2 && <option value="">None</option>}
                {stocks.map(({ symbol, name }) => (
                  <option key={symbol} value={symbol} disabled={chosen.includes(symbol) && chosen[place] !== symbol}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div role="group" aria-label="Time range" className="mt-6 mb-4 flex gap-1.5 max-sm:phone-tabs">
          {longRanges.map(({ name }) => (
            <PillButton key={name} pressed={range === name} onClick={() => setRange(name)}>{name}</PillButton>
          ))}
        </div>

        <LoadStatus status={past.status} what="chart" onRetry={past.reload} />
        {lines && (
          <>
            <Winner lines={lines} range={range} nameOf={nameOf} />
            <Legend lines={lines} day={hovered} />
            <div className="h-72 max-sm:-mx-4 max-sm:h-64 sm:h-96">
              <Suspense fallback={<LoadStatus status="loading" what="chart" />}>
                <CompareChart lines={lines} range={range} onHover={setHovered} />
              </Suspense>
            </div>
            <Numbers lines={lines} live={live} exchange={exchange} nameOf={nameOf} />
          </>
        )}
      </div>
    </>
  );
}

function Winner({ lines, range, nameOf }) {
  const [first, second] = [...lines].sort((a, b) => b.change - a.change);
  const points = ((first.change - second.change) * 100).toFixed(2);
  return (
    <p className="text-lg max-sm:text-base">
      <b className="font-semibold">{nameOf(first.symbol)}</b> did best over {periodNames[range]}, {points} percentage
      points ahead of {nameOf(second.symbol)}.
    </p>
  );
}

// The growth of each stock on the day under the pointer, or until now.
function Legend({ lines, day }) {
  return (
    <ul aria-label="Growth" className="mt-3 mb-2 flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
      {lines.map(({ symbol, points, change }, i) => (
        <li key={symbol} className="flex items-center gap-2">
          <span aria-hidden="true" className={`h-0.5 w-4 ${dots[i]}`} />
          <span className="text-muted">{symbol}</span>
          <span className="font-medium">
            {formatPercent(day ? (points.findLast(({ time }) => time <= day)?.value ?? 0) : change)}
          </span>
        </li>
      ))}
      <li className="text-muted">{day ? showDay.format(new Date(day)) : 'Until now'}</li>
    </ul>
  );
}

function Numbers({ lines, live, exchange, nameOf }) {
  const cell = 'py-3 pl-4 max-sm:pl-3 text-right whitespace-nowrap';
  return (
    // On a phone the table is wider than the screen, so it scrolls sideways by itself.
    <div role="region" aria-label="The numbers" tabIndex={0} className="mt-6 overflow-x-auto outline-link">
      <table className="w-full tabular-nums">
        <thead className="text-sm text-muted">
          <tr className="border-b border-line">
            <th scope="col" className="py-2 text-left font-normal">Stock</th>
            <th scope="col" className={`${cell} font-normal`}>Growth</th>
            <th scope="col" className={`${cell} font-normal`}>₹10,000 became</th>
            <th scope="col" className={`${cell} font-normal`}>Price now</th>
            <th scope="col" className={`${cell} font-normal`}>Lowest</th>
            <th scope="col" className={`${cell} font-normal`}>Highest</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(({ symbol, change, worthPaise, lowPaise, highPaise }, i) => (
            <tr key={symbol} className="border-b border-line last:border-b-0">
              <th scope="row" className="py-3 text-left font-medium">
                <Link
                  to={`/stocks/${encodeURIComponent(symbol)}?exchange=${exchange}`}
                  className="flex items-center gap-2 outline-link hover:underline"
                >
                  <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${dots[i]}`} />
                  <span className="max-sm:max-w-24 max-sm:truncate">{nameOf(symbol)}</span>
                </Link>
              </th>
              <td className={cell}>{formatPercent(change)}</td>
              <td className={cell}>{formatPaise(worthPaise)}</td>
              <td className={cell}>{formatPaise(live[i])}</td>
              <td className={cell}>{formatPaise(lowPaise)}</td>
              <td className={cell}>{formatPaise(highPaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
