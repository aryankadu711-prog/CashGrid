import { lazy, Suspense, useMemo } from 'react';
import { LoadStatus } from './LoadStatus.jsx';

// The chart library is large, so the browser downloads it after the rest of the page.
const StockChart = lazy(() => import('./StockChart.jsx').then((file) => ({ default: file.StockChart })));

const noPoints = []; // StockChart only needs minute prices for its 1D range

// Draws the user's total value with the same chart as a stock.
// values: [{ day: '2026-12-31', valuePaise: 10012300 }, …], oldest first.
export function ValueChart({ values }) {
  // The chart expects candles. A line only needs the closing price of each.
  // useMemo keeps the same list between renders, so the chart doesn't start again.
  const days = useMemo(() => values.map(({ day, valuePaise }) => ({ time: day, close: valuePaise })), [values]);

  return (
    <div className="h-72 max-sm:-mx-4 max-sm:h-64 sm:h-96">
      <Suspense fallback={<LoadStatus status="loading" what="chart" />}>
        <StockChart points={noPoints} days={days} range="5Y" kind="line" pricePaise={days.at(-1).close} />
      </Suspense>
    </div>
  );
}
