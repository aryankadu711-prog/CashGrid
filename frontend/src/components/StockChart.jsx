import { useEffect, useRef } from 'react';
import { AreaSeries, CandlestickSeries, createChart } from 'lightweight-charts';
import { useTheme } from '../context/ThemeContext.jsx';
import { toCandles } from '../lib/candles.js';
import { formatPaise } from '../lib/money.js';

const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const showTime = (seconds) => clock.format(new Date(seconds * 1000));
const showDayAndTime = (seconds) => `${day.format(new Date(seconds * 1000))}, ${showTime(seconds)}`;

// Reads a color from index.css, such as --color-up. The chart can't use CSS classes.
const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

// A function, so that the colors are read again after a switch to dark or light mode.
const getOptions = () => ({
  autoSize: true,
  layout: {
    textColor: cssColor('muted'),
    fontFamily: 'system-ui, sans-serif',
    background: { color: 'transparent' },
  },
  grid: { vertLines: { visible: false }, horzLines: { color: cssColor('line') } },
  rightPriceScale: { borderVisible: false },
  localization: {
    priceFormatter: formatPaise,
    // The library shows UTC by default. These show the time where the user is.
    timeFormatter: showDayAndTime,
  },
  timeScale: {
    borderVisible: false,
    timeVisible: true,
    // Types 0 to 2 mark a new day in UTC, which is 5:30 am in India, so show the time too.
    tickMarkFormatter: (time, type) => (type <= 2 ? showDayAndTime : showTime)(time),
  },
  // Let the page scroll normally when the pointer is over the chart.
  handleScroll: { mouseWheel: false, vertTouchDrag: false },
  handleScale: { mouseWheel: false },
});

// The two ways to draw the prices. seconds is how much time one step of the chart covers.
const kinds = {
  line: {
    seconds: 60,
    series: AreaSeries,
    getStyle: () => ({
      lineColor: cssColor('link'),
      lineWidth: 2,
      topColor: `${cssColor('link')}4d`, // 4d and 0d make the color see-through
      bottomColor: `${cssColor('link')}0d`,
    }),
    toStep: ({ time, close }) => ({ time, value: close }),
  },
  candles: {
    seconds: 15 * 60,
    series: CandlestickSeries,
    getStyle: () => ({
      upColor: cssColor('up'),
      wickUpColor: cssColor('up'),
      downColor: cssColor('down'),
      wickDownColor: cssColor('down'),
      borderVisible: false,
    }),
    toStep: (candle) => candle,
  },
};

// points is the history from the server. pricePaise is the newest live price.
// kind is 'line' or 'candles'.
export function StockChart({ points, pricePaise, kind }) {
  const { theme } = useTheme();
  const box = useRef(null);
  const series = useRef(null);
  const prices = useRef([]); // the history, plus every live price since the page opened

  useEffect(() => {
    prices.current = [...points];
  }, [points]);

  // The chart library draws on its own, outside React. So create it when the component
  // appears or the kind or theme changes, and remove it when it is no longer needed.
  useEffect(() => {
    const { seconds, series: type, getStyle, toStep } = kinds[kind];
    const chart = createChart(box.current, getOptions());
    series.current = chart.addSeries(type, getStyle());
    series.current.setData(toCandles(prices.current, seconds).map(toStep));
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [points, kind, theme]);

  // Each live price changes the last step of the chart, or starts a new one.
  useEffect(() => {
    const { seconds, toStep } = kinds[kind];
    const now = Math.floor(Date.now() / 1000);
    const time = Math.max(prices.current.at(-1)?.time ?? 0, now); // time can't go backwards
    prices.current.push({ time, pricePaise });
    series.current.update(toStep(toCandles(prices.current, seconds).at(-1)));
  }, [points, kind, theme, pricePaise]);

  return <div ref={box} aria-hidden="true" className="h-72 w-full sm:h-96" />;
}
