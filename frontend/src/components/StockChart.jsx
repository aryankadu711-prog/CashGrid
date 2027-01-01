import { useEffect, useImperativeHandle, useRef } from 'react';
import { AreaSeries, CandlestickSeries, createChart, LineSeries, LineStyle } from 'lightweight-charts';
import { useTheme } from '../context/ThemeContext.jsx';
import { movingAverage, priceBands, relativeStrength, withLiveCandle } from '../lib/analysis.js';
import { toCandles } from '../lib/candles.js';
import { formatPaise } from '../lib/money.js';
import { isPhone } from '../lib/phone.js';
import { lastMonths, ranges } from '../lib/ranges.js';

const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const showTime = (seconds) => clock.format(new Date(seconds * 1000));
const showDayAndTime = (seconds) => `${day.format(new Date(seconds * 1000))}, ${showTime(seconds)}`;

// Reads a color from index.css, such as --color-up. The chart can't use CSS classes.
const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

// A function, so that the colors are read again after a switch to dark or light mode.
const getOptions = (isDaily) => ({
  autoSize: true,
  layout: {
    textColor: cssColor('muted'),
    fontFamily: 'system-ui, sans-serif',
    ...(isPhone() && { fontSize: 11 }),
    background: { color: 'transparent' },
    panes: { separatorColor: cssColor('line'), enableResize: false },
  },
  grid: { vertLines: { visible: false }, horzLines: { color: cssColor('line'), visible: !isPhone() } },
  rightPriceScale: { borderVisible: false },
  localization: {
    // The library shows UTC by default. This shows the time where the user is.
    ...(!isDaily && { timeFormatter: showDayAndTime }),
  },
  timeScale: {
    borderVisible: false,
    minBarSpacing: 0.05, // small enough to fit five years on a phone
    // Types 0 to 2 mark a new day in UTC, which is 5:30 am in India, so show the time too.
    ...(!isDaily && {
      timeVisible: true,
      tickMarkFormatter: (time, type) => (type <= 2 ? showDayAndTime : showTime)(time),
    }),
  },
  // Let the page scroll normally when the pointer is over the chart.
  // Dragging sideways and pinching still move and zoom the chart.
  handleScroll: { mouseWheel: false, vertTouchDrag: false },
  handleScale: { mouseWheel: false },
});

// Each line says how to write its own numbers, because RSI is not an amount of money.
const inRupees = { type: 'custom', minMove: 1, formatter: formatPaise };
// On phones, whole rupees without the sign keep the numbers at the side narrow, so the line gets more room.
const wholeRupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inShort = { type: 'custom', minMove: 100, formatter: (paise) => wholeRupees.format(paise / 100) };
const asNumber = { type: 'custom', minMove: 1, formatter: (value) => String(Math.round(value)) };
const RSI_HEIGHT = 90; // pixels

// A thin line on top of the prices. The price labels at the side stay for the price itself.
const thinLine = (color, options) => ({ color: cssColor(color), lineWidth: 2, priceLineVisible: false, lastValueVisible: false, priceFormat: inRupees, ...options });

// The two ways to draw the prices. minutes is how much time one step covers on the 1D chart.
const kinds = {
  line: {
    minutes: 1,
    phoneMinutes: 15, // a whole day of single minutes is a blur on a small screen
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
    minutes: 15,
    phoneMinutes: 15,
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

const stepMinutes = (kind) => (isPhone() ? kinds[kind].phoneMinutes : kinds[kind].minutes);

// Shows more or fewer steps around the middle of the chart. Below 1 zooms in, above 1 out.
function zoomBy(chart, factor) {
  const visible = chart.timeScale().getVisibleLogicalRange();
  if (!visible) return;
  const middle = (visible.from + visible.to) / 2;
  const half = Math.max(5, ((visible.to - visible.from) / 2) * factor);
  chart.timeScale().setVisibleLogicalRange({ from: middle - half, to: middle + half });
}

// points: the prices of today, minute by minute, for the 1D range.
// days: one candle a day, oldest first, for the longer ranges.
// range: a name from lib/ranges.js. kind: 'line' or 'candles'.
// pricePaise: the newest live price. showAverage: draws the 50-day average too.
// showBands and showRsi: the two Pro tools, from lib/analysis.js.
// ref: gives the parent zoomIn, zoomOut and reset, for its buttons.
export function StockChart({ points, days, range, kind, pricePaise, showAverage, showBands, showRsi, ref }) {
  const { theme } = useTheme();
  const box = useRef(null);
  const chart = useRef(null);
  const series = useRef(null);
  const showRange = useRef(null);
  const prices = useRef([]); // the points, plus every live price since the page opened

  const { months } = ranges.find(({ name }) => name === range);
  const isDaily = Boolean(months);

  useEffect(() => {
    prices.current = [...points];
  }, [points]);

  // The chart library draws on its own, outside React. So create it when the component
  // appears or its settings change, and remove it when it is no longer needed.
  useEffect(() => {
    const { series: type, getStyle, toStep } = kinds[kind];
    const minutes = stepMinutes(kind);
    const steps = isDaily ? days : toCandles(prices.current, minutes * 60);

    chart.current = createChart(box.current, getOptions(isDaily));
    series.current = chart.current.addSeries(type, { ...getStyle(), priceFormat: isPhone() ? inShort : inRupees });
    series.current.setData(steps.map(toStep));

    if (isDaily && showAverage) {
      chart.current.addSeries(LineSeries, thinLine('muted')).setData(movingAverage(days, 50));
    }
    if (isDaily && showBands) {
      const bands = priceBands(days);
      for (const name of ['upper', 'middle', 'lower']) {
        const options = thinLine('gold', { lineWidth: 1, lineStyle: name === 'middle' ? LineStyle.Dashed : LineStyle.Solid });
        chart.current.addSeries(LineSeries, options).setData(bands.map((band) => ({ time: band.time, value: band[name] })));
      }
    }
    if (isDaily && showRsi) {
      // RSI runs from 0 to 100, so it gets its own small chart below the prices.
      const options = thinLine('gold', { priceFormat: asNumber, lastValueVisible: true });
      const line = chart.current.addSeries(LineSeries, { ...options, autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) }, 1);
      line.setData(relativeStrength(days));
      for (const price of [30, 70]) line.createPriceLine({ price, color: cssColor('field'), lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true });
      chart.current.panes()[1].setHeight(RSI_HEIGHT);
    }

    // All five years are loaded, so the user can drag back past the chosen range.
    showRange.current = () => {
      if (!isDaily) return chart.current.timeScale().fitContent();
      const count = lastMonths(steps, months).length;
      chart.current.timeScale().setVisibleLogicalRange({ from: steps.length - count, to: steps.length });
    };
    showRange.current();

    // Pinching on a Mac trackpad arrives as a scroll with ctrlKey set. A normal scroll does not.
    const element = box.current;
    const handlePinch = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault(); // otherwise the browser zooms the whole page
      zoomBy(chart.current, event.deltaY > 0 ? 1.05 : 0.95);
    };
    element.addEventListener('wheel', handlePinch, { passive: false });

    return () => {
      element.removeEventListener('wheel', handlePinch);
      chart.current.remove();
    };
  }, [points, days, isDaily, months, kind, theme, showAverage, showBands, showRsi]);

  // Each live price changes the last step of the chart, or starts a new one.
  useEffect(() => {
    const { toStep } = kinds[kind];
    const minutes = stepMinutes(kind);
    const now = Math.floor(Date.now() / 1000);
    const time = Math.max(prices.current.at(-1)?.time ?? 0, now); // time can't go backwards
    prices.current.push({ time, pricePaise });

    const steps = isDaily
      ? withLiveCandle(days, pricePaise)
      : toCandles(prices.current, minutes * 60);
    series.current.update(toStep(steps.at(-1)));
  }, [points, days, isDaily, months, kind, theme, showAverage, showBands, showRsi, pricePaise]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => zoomBy(chart.current, 0.7),
    zoomOut: () => zoomBy(chart.current, 1.4),
    reset: () => showRange.current(),
  }));

  return <div ref={box} aria-hidden="true" className="h-72 w-full max-sm:h-64 sm:h-96" />;
}
