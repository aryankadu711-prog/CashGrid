import { useEffect, useRef } from 'react';
import { createChart, LineSeries } from 'lightweight-charts';
import { useTheme } from '../context/ThemeContext.jsx';
import { formatPercent } from '../lib/money.js';
import { isPhone } from '../lib/phone.js';

// On phones, +24% instead of +23.75% leaves more room for the lines.
const shortPercent = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' });

// Reads a color from index.css. The chart can't use CSS classes.
const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

// One line for each stock, as growth since the first day.
// lines: [{ symbol, points: [{ time, value }] }, …]. range only says when to fit the chart again.
// onHover gets the day under the pointer, or null.
export function CompareChart({ lines, range, onHover }) {
  const { theme } = useTheme();
  const box = useRef(null);
  const chart = useRef(null);
  const series = useRef([]);
  const count = lines.length;
  const symbols = lines.map(({ symbol }) => symbol).join();

  useEffect(() => {
    chart.current = createChart(box.current, {
      autoSize: true,
      layout: { textColor: cssColor('muted'), fontFamily: 'system-ui, sans-serif', background: { color: 'transparent' }, ...(isPhone() && { fontSize: 11 }) },
      grid: { vertLines: { visible: false }, horzLines: { color: cssColor('line'), visible: !isPhone() } },
      rightPriceScale: { borderVisible: false },
      localization: { priceFormatter: isPhone() ? shortPercent.format : formatPercent },
      timeScale: { borderVisible: false, minBarSpacing: 0.05, fixLeftEdge: true, fixRightEdge: true, lockVisibleTimeRangeOnResize: true },
      handleScroll: { mouseWheel: false, vertTouchDrag: false },
      handleScale: { mouseWheel: false },
    });
    series.current = Array.from({ length: count }, (_, i) =>
      chart.current.addSeries(LineSeries, { color: cssColor(`series-${i + 1}`), lineWidth: 2, priceLineVisible: false }),
    );
    // A thin line at 0%, where every stock starts.
    series.current[0].createPriceLine({ price: 0, color: cssColor('muted'), lineWidth: 1, axisLabelVisible: false });
    chart.current.subscribeCrosshairMove(({ time }) => onHover(time ?? null));
    return () => {
      series.current = [];
      chart.current.remove();
    };
  }, [count, theme, onHover]);

  // Runs again with each live price, and keeps the zoom.
  useEffect(() => {
    lines.forEach(({ points }, i) => series.current[i].setData(points));
  }, [lines, theme]);

  useEffect(() => {
    chart.current.timeScale().fitContent();
  }, [range, symbols, theme]);

  return <div ref={box} aria-hidden="true" className="h-72 w-full max-sm:h-64 sm:h-96" />;
}
