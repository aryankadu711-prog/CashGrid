import { useEffect, useRef } from 'react';
import { CandlestickSeries, createChart, LineSeries } from 'lightweight-charts';
import { toCandles } from '../lib/candles.js';
import { formatPaise } from '../lib/money.js';

const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const showTime = (seconds) => clock.format(new Date(seconds * 1000));
const showDayAndTime = (seconds) => `${day.format(new Date(seconds * 1000))}, ${showTime(seconds)}`;

const options = {
  autoSize: true,
  layout: { textColor: '#475569', fontFamily: 'system-ui, sans-serif', background: { color: '#ffffff' } },
  grid: { vertLines: { visible: false }, horzLines: { color: '#e2e8f0' } },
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
};

const GREEN = '#047857';
const RED = '#b91c1c';

// The two ways to draw the prices. seconds is how much time one step of the chart covers.
const kinds = {
  line: {
    seconds: 60,
    series: LineSeries,
    style: { color: GREEN, lineWidth: 2 },
    toStep: ({ time, close }) => ({ time, value: close }),
  },
  candles: {
    seconds: 15 * 60,
    series: CandlestickSeries,
    style: {
      upColor: GREEN,
      wickUpColor: GREEN,
      downColor: RED,
      wickDownColor: RED,
      borderVisible: false,
    },
    toStep: (candle) => candle,
  },
};

// points is the history from the server. pricePaise is the newest live price.
// kind is 'line' or 'candles'.
export function StockChart({ points, pricePaise, kind }) {
  const box = useRef(null);
  const series = useRef(null);
  const prices = useRef([]); // the history, plus every live price since the page opened

  useEffect(() => {
    prices.current = [...points];
  }, [points]);

  // The chart library draws on its own, outside React. So create it when the component
  // appears or the kind changes, and remove it when it is no longer needed.
  useEffect(() => {
    const { seconds, series: type, style, toStep } = kinds[kind];
    const chart = createChart(box.current, options);
    series.current = chart.addSeries(type, style);
    series.current.setData(toCandles(prices.current, seconds).map(toStep));
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [points, kind]);

  // Each live price changes the last step of the chart, or starts a new one.
  useEffect(() => {
    const { seconds, toStep } = kinds[kind];
    const now = Math.floor(Date.now() / 1000);
    const time = Math.max(prices.current.at(-1)?.time ?? 0, now); // time can't go backwards
    prices.current.push({ time, pricePaise });
    series.current.update(toStep(toCandles(prices.current, seconds).at(-1)));
  }, [points, kind, pricePaise]);

  return <div ref={box} aria-hidden="true" className="h-72 w-full sm:h-96" />;
}
