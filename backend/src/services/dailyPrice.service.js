import { DailyPrice } from '../models/dailyPrice.model.js';
import { PriceSnapshot } from '../models/priceSnapshot.model.js';
import { Stock } from '../models/stock.model.js';

const DAY = 24 * 60 * 60 * 1000;
const YEARS = 5;

const formatDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
export const indianDay = (time) => formatDay.format(time); // such as 2026-12-31
const startOf = (day) => new Date(`${day}T00:00:00+05:30`);

// Makes up past days for one stock, newest first. It starts at the last known price and
// walks backwards, so the made-up past joins up with the present.
export function makeCandles(closePaise, count, random = Math.random) {
  const candles = [];
  let close = closePaise;
  for (let i = 0; i < count; i += 1) {
    // Most days move less than 1%, a few move more, and prices grow slowly over the years.
    const move = (random() + random() - 1) * 0.025 + 0.0004;
    const open = Math.max(1, Math.round(close / (1 + move)));
    const high = Math.round(Math.max(open, close) * (1 + random() * 0.008));
    const low = Math.max(1, Math.round(Math.min(open, close) * (1 - random() * 0.008)));
    candles.push({ open, high, low, close });
    close = open; // the day before ended where this day began
  }
  return candles;
}

// The weekdays before today, newest first. Stock markets rest at the weekend.
function pastWeekdays(now) {
  const days = [];
  for (let daysAgo = 1; daysAgo <= YEARS * 365; daysAgo += 1) {
    const day = indianDay(now - daysAgo * DAY);
    const weekday = new Date(day).getUTCDay(); // 0 is Sunday, 6 is Saturday
    if (weekday !== 0 && weekday !== 6) days.push(day);
  }
  return days;
}

// Gives the long charts something to show: five years of made-up days.
// Does nothing if there are days already.
export async function fillDailyPrices(now = Date.now()) {
  await DailyPrice.init();
  if (await DailyPrice.exists({})) return;

  const stocks = await Stock.find().lean();
  if (stocks.length === 0) return;

  const days = pastWeekdays(now);
  const past = stocks.map(({ symbol, previousClosePaise }) => [
    symbol,
    makeCandles(previousClosePaise, days.length),
  ]);

  try {
    await DailyPrice.insertMany(
      days.map((day, i) => ({
        day,
        candles: Object.fromEntries(past.map(([symbol, candles]) => [symbol, candles[i]])),
      })),
    );
  } catch (error) {
    // 11000 means the day is taken: another copy of the server is filling them right now.
    if (error.code !== 11000) throw error;
  }
}

// Turns minute prices into one candle per stock.
function toCandles(snapshots) {
  const candles = {};
  for (const { prices } of snapshots) {
    for (const [symbol, price] of Object.entries(prices)) {
      const candle = (candles[symbol] ??= { open: price, high: price, low: price, close: price });
      candle.high = Math.max(candle.high, price);
      candle.low = Math.min(candle.low, price);
      candle.close = price;
    }
  }
  return candles;
}

// Saves each finished day that has minute prices but no candles yet.
// Minute prices are deleted after a week, so this keeps the part worth keeping.
export async function saveFinishedDays(now = Date.now()) {
  const today = indianDay(now);
  const last = await DailyPrice.findOne().sort({ day: -1 }).lean();
  const from = last ? new Date(startOf(last.day).getTime() + DAY) : new Date(0);
  const snapshots = await PriceSnapshot.find({ time: { $gte: from, $lt: startOf(today) } })
    .sort({ time: 1 })
    .lean();

  const byDay = Object.groupBy(snapshots, ({ time }) => indianDay(time));
  for (const [day, list] of Object.entries(byDay)) {
    await DailyPrice.updateOne({ day }, { $setOnInsert: { candles: toCandles(list) } }, { upsert: true });
  }
}

// Every day of one stock, oldest first, with today's unfinished candle at the end.
export async function getDailyCandles(symbol, now = Date.now()) {
  const field = `candles.${symbol}`;
  const today = indianDay(now);
  const [days, snapshots] = await Promise.all([
    DailyPrice.find({ [field]: { $exists: true }, day: { $lt: today } })
      .select(`day ${field}`)
      .sort({ day: 1 })
      .lean(),
    PriceSnapshot.find({ time: { $gte: startOf(today) }, [`prices.${symbol}`]: { $exists: true } })
      .select(`prices.${symbol}`)
      .sort({ time: 1 })
      .lean(),
  ]);

  const candles = days.map(({ day, candles: all }) => ({ time: day, ...all[symbol] }));
  if (snapshots.length > 0) candles.push({ time: today, ...toCandles(snapshots)[symbol] });
  return candles;
}
