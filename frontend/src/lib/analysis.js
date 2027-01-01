import { lastMonths } from './ranges.js';

const indianDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }); // such as 2026-12-31

const average = (numbers) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length;

// For each day, the average closing price of the last `count` days up to that day.
// Starts at the first day that has enough days before it.
export function movingAverage(candles, count) {
  const result = [];
  let sum = 0;
  candles.forEach(({ time, close }, i) => {
    sum += close;
    if (i >= count) sum -= candles[i - count].close; // the day that is now too old
    if (i >= count - 1) result.push({ time, value: sum / count });
  });
  return result;
}

// Price bands: the 20-day average, and two lines around it. The distance grows when the price jumps
// around more (2 standard deviations). Prices mostly stay between the lines.
export function priceBands(candles, count = 20) {
  return movingAverage(candles, count).map(({ time, value }, i) => {
    const closes = candles.slice(i, i + count).map((candle) => candle.close);
    const distance = 2 * Math.sqrt(average(closes.map((close) => (close - value) ** 2)));
    return { time, upper: value + distance, middle: value, lower: value - distance };
  });
}

// RSI, the relative strength index: 100 when every recent day rose, and 0 when every day fell.
// This is Wilder's version, in which older days count less and less.
export function relativeStrength(candles, count = 14) {
  const result = [];
  let gain = 0;
  let loss = 0;
  for (let i = 1; i < candles.length; i += 1) {
    const change = candles[i].close - candles[i - 1].close;
    const weight = Math.min(i, count); // the first days are a plain average
    gain += (Math.max(change, 0) - gain) / weight;
    loss += (Math.max(-change, 0) - loss) / weight;
    if (i >= count) result.push({ time: candles[i].time, value: gain + loss === 0 ? 50 : (100 * gain) / (gain + loss) });
  }
  return result;
}

// Adds the live price to today's candle, or starts one if today has none yet.
export function withLiveCandle(candles, pricePaise, now = Date.now()) {
  const today = indianDay.format(now);
  const last = candles.at(-1);
  if (last?.time !== today) {
    return [...candles, { time: today, open: pricePaise, high: pricePaise, low: pricePaise, close: pricePaise }];
  }
  const live = {
    ...last,
    high: Math.max(last.high, pricePaise),
    low: Math.min(last.low, pricePaise),
    close: pricePaise,
  };
  return [...candles.slice(0, -1), live];
}

// How much the price changed over some months, such as 0.12 for 12% higher.
export function changeOver(candles, months) {
  const period = lastMonths(candles, months);
  return (period.at(-1).close - period[0].open) / period[0].open;
}

// Everything the analysis on the stock page shows, worked out from past days.
// candles must be oldest first and end with today. Gives null when there are too few days.
export function analyse(candles) {
  if (candles.length < 200) return null;

  const price = candles.at(-1).close;
  const year = lastMonths(candles, 12);
  const high = Math.max(...year.map((candle) => candle.high));
  const low = Math.min(...year.map((candle) => candle.low));
  const average50 = movingAverage(candles, 50).at(-1).value;
  const average200 = movingAverage(candles, 200).at(-1).value;

  // The size of each day's move, whether up or down.
  const moves = year.slice(1).map((candle, i) => Math.abs(candle.close / year[i].close - 1));

  let trend = 'mixed';
  if (price > average50 && average50 > average200) trend = 'up';
  if (price < average50 && average50 < average200) trend = 'down';

  return {
    trend,
    high,
    low,
    place: (price - low) / (high - low || 1), // 0 at the year's lowest price, 1 at its highest
    average50,
    average200,
    typicalMove: average(moves),
  };
}
