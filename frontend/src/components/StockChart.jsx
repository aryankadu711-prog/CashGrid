import { useEffect, useRef } from 'react';
import { createChart, LineSeries } from 'lightweight-charts';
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

// points is the history from the server. pricePaise is the newest live price.
export function StockChart({ points, pricePaise }) {
  const box = useRef(null);
  const line = useRef(null);
  const lastTime = useRef(0);

  // The chart library draws on its own, outside React. So create it when the component
  // appears, and remove it when the component goes away.
  useEffect(() => {
    const chart = createChart(box.current, options);
    line.current = chart.addSeries(LineSeries, { color: '#047857', lineWidth: 2 });
    line.current.setData(points.map((point) => ({ time: point.time, value: point.pricePaise })));
    lastTime.current = points.at(-1)?.time ?? 0;
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [points]);

  // Move the end of the line with each live price. A new minute adds a new point.
  useEffect(() => {
    const minute = Math.floor(Date.now() / 60_000) * 60;
    lastTime.current = Math.max(lastTime.current, minute); // time can't go backwards
    line.current.update({ time: lastTime.current, value: pricePaise });
  }, [points, pricePaise]);

  return <div ref={box} aria-hidden="true" className="h-72 w-full sm:h-96" />;
}
