import { lazy, Suspense, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { ranges } from '../lib/ranges.js';
import { LoadStatus } from './LoadStatus.jsx';
import { PillButton } from './PillButton.jsx';
import { ProBadge } from './ProBadge.jsx';

// The chart library is large, so the browser downloads it after the rest of the page.
const StockChart = lazy(() => import('./StockChart.jsx').then((file) => ({ default: file.StockChart })));

const zoomButtons = [
  { action: 'zoomOut', label: 'Zoom out', icon: 'M6 12h12' },
  { action: 'zoomIn', label: 'Zoom in', icon: 'M6 12h12M12 6v12' },
  { action: 'reset', label: 'Reset zoom', icon: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' },
];

// One empty list for every render. A new [] each time would make the chart start again.
const noPrices = [];

// A chart with its buttons, for the dashboard and the stock page.
// minutes and daily come from useStockPrices.
export function ChartPanel({ minutes, daily, pricePaise }) {
  const [range, setRange] = useState('1D');
  const [kind, setKind] = useState('line');
  const { isPro } = useAuth().user;
  const [showAverage, setShowAverage] = useState(false);
  const [showBands, setShowBands] = useState(false);
  const [showRsi, setShowRsi] = useState(false);
  const chart = useRef(null);

  const isDaily = range !== '1D';
  const source = isDaily ? daily : minutes; // the data that the chosen range needs

  return (
    // On phones the time ranges fill the first row, and the chart type moves below the chart, next to the zoom.
    // max-sm:contents makes a box disappear, so that the things in it can be put in order with the rest.
    <div className="max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between max-sm:gap-y-3">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-sm:contents">
        <div role="group" aria-label="Time range" className="flex gap-1.5 max-sm:phone-tabs">
          {ranges.map(({ name }) => (
            <PillButton key={name} pressed={range === name} onClick={() => setRange(name)}>
              {name}
            </PillButton>
          ))}
        </div>
        <div role="group" aria-label="Chart type" className="flex gap-1.5 max-sm:order-2">
          <PillButton pressed={kind === 'line'} onClick={() => setKind('line')}>Line</PillButton>
          <PillButton pressed={kind === 'candles'} onClick={() => setKind('candles')}>Candles</PillButton>
        </div>
      </div>

      {/* The fixed height stops the page from jumping while a chart loads. */}
      <div className="h-72 max-sm:order-1 max-sm:-mx-4 max-sm:h-64 max-sm:w-[calc(100%+2rem)] max-sm:shrink-0 sm:h-96">
        <LoadStatus status={source.status} what="chart" onRetry={source.reload} />
        {source.status === 'ready' && (
          <Suspense fallback={<LoadStatus status="loading" what="chart" />}>
            <StockChart
              ref={chart}
              points={minutes.data?.points ?? noPrices}
              days={daily.data?.candles ?? noPrices}
              range={range}
              kind={kind}
              pricePaise={pricePaise}
              showAverage={showAverage}
              showBands={isPro && showBands}
              showRsi={isPro && showRsi}
            />
          </Suspense>
        )}
      </div>

      <div className="mt-3 flex min-h-9 flex-wrap items-center justify-between gap-3 max-sm:contents">
        <div role="group" aria-label="Zoom" className="flex gap-1.5 max-sm:order-2">
          {zoomButtons.map(({ action, label, icon }) => (
            <button
              key={action}
              type="button"
              aria-label={label}
              title={label}
              onClick={() => chart.current?.[action]()}
              className="grid size-9 place-items-center rounded-full border border-line outline-offset-2 outline-link hover:bg-soft"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d={icon} />
              </svg>
            </button>
          ))}
        </div>
        {isDaily && (
          <div role="group" aria-label="Lines" className="flex flex-wrap items-center gap-1.5 max-sm:order-3 max-sm:w-full">
            <PillButton pressed={showAverage} onClick={() => setShowAverage(!showAverage)}>50-day average</PillButton>
            {isPro ? (
              <>
                <PillButton pressed={showBands} onClick={() => setShowBands(!showBands)}>Price bands</PillButton>
                <PillButton pressed={showRsi} onClick={() => setShowRsi(!showRsi)}>RSI</PillButton>
              </>
            ) : (
              <Link to="/pro" className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm font-medium outline-offset-2 outline-link hover:bg-soft">
                Bands and RSI <ProBadge />
              </Link>
            )}
          </div>
        )}
      </div>

      {isDaily && isPro && showBands && (
        <p className="mt-3 text-sm text-muted max-sm:order-4 max-sm:mt-0 max-sm:w-full">
          Price bands: prices mostly stay between the two gold lines. Outside them, the price made an unusual move.
        </p>
      )}
      {isDaily && isPro && showRsi && (
        <p className="mt-3 text-sm text-muted max-sm:order-4 max-sm:mt-0 max-sm:w-full">
          RSI, below the prices: above 70 the price rose fast in the last weeks, and below 30 it fell fast.
        </p>
      )}
      {kind === 'candles' && (
        <p className="mt-3 text-sm text-muted max-sm:order-4 max-sm:mt-0 max-sm:w-full">
          Each candle is {isDaily ? 'one day' : '15 minutes'}. Blue means the price rose, red means it
          fell. The thin lines show the highest and lowest price.
        </p>
      )}
    </div>
  );
}
