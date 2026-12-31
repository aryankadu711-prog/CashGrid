import { lazy, Suspense, useRef, useState } from 'react';
import { ranges } from '../lib/ranges.js';
import { LoadStatus } from './LoadStatus.jsx';
import { PillButton } from './PillButton.jsx';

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
  const [showAverage, setShowAverage] = useState(false);
  const chart = useRef(null);

  const isDaily = range !== '1D';
  const source = isDaily ? daily : minutes; // the data that the chosen range needs

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div role="group" aria-label="Time range" className="flex gap-1.5">
          {ranges.map(({ name }) => (
            <PillButton key={name} pressed={range === name} onClick={() => setRange(name)}>
              {name}
            </PillButton>
          ))}
        </div>
        <div role="group" aria-label="Chart type" className="flex gap-1.5">
          <PillButton pressed={kind === 'line'} onClick={() => setKind('line')}>Line</PillButton>
          <PillButton pressed={kind === 'candles'} onClick={() => setKind('candles')}>Candles</PillButton>
        </div>
      </div>

      {/* The fixed height stops the page from jumping while a chart loads. */}
      <div className="h-72 sm:h-96">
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
            />
          </Suspense>
        )}
      </div>

      <div className="mt-3 flex min-h-9 flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Zoom" className="flex gap-1.5">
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
          <PillButton pressed={showAverage} onClick={() => setShowAverage(!showAverage)}>50-day average</PillButton>
        )}
      </div>

      {kind === 'candles' && (
        <p className="mt-3 text-sm text-muted">
          Each candle is {isDaily ? 'one day' : '15 minutes'}. Blue means the price rose, red means it
          fell. The thin lines show the highest and lowest price.
        </p>
      )}
    </div>
  );
}
