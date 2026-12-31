import { PriceSnapshot } from '../models/priceSnapshot.model.js';
import { Stock } from '../models/stock.model.js';
import { indianDay, saveFinishedDays } from './dailyPrice.service.js';
import { priceOn } from './exchange.service.js';

const MINUTE = 60 * 1000;
const HISTORY_POINTS = 720;
const TREND_POINTS = 40;

const startOfMinute = (time) => new Date(Math.floor(time / MINUTE) * MINUTE);


// Makes up the next price: a small random step, plus a gentle pull back towards
// yesterday's price so that it never wanders off. It stays within 10% of yesterday.
export function nextPrice(pricePaise, previousClosePaise, random = Math.random) {
  const step = (random() - 0.5) * 0.003;
  const pull = ((previousClosePaise - pricePaise) / previousClosePaise) * 0.01;
  const price = Math.round(pricePaise * (1 + step + pull));

  const lowest = Math.max(1, Math.ceil(previousClosePaise * 0.9));
  const highest = Math.max(1, Math.floor(previousClosePaise * 1.1));
  return Math.min(highest, Math.max(lowest, price));
}

// Moves every price once, saves the result, and returns it.
export async function movePrices(now = Date.now()) {
  const tradingDay = indianDay(now);
  const stocks = await Stock.find().lean(); // lean gives plain objects, which is faster

  const moved = stocks.map((stock) => {
    // On a new day, the last price becomes the previous close.
    const isNewDay = stock.tradingDay && stock.tradingDay !== tradingDay;
    const previousClosePaise = isNewDay ? stock.pricePaise : stock.previousClosePaise;
    return {
      symbol: stock.symbol,
      pricePaise: nextPrice(stock.pricePaise, previousClosePaise),
      previousClosePaise,
    };
  });
  if (moved.length === 0) return moved;

  // The first round of a new day also saves the candles of the day that ended.
  if (stocks.some((stock) => stock.tradingDay && stock.tradingDay !== tradingDay)) {
    await saveFinishedDays(now);
  }

  await Stock.bulkWrite(
    moved.map(({ symbol, ...prices }) => ({
      updateOne: { filter: { symbol }, update: { $set: { ...prices, tradingDay } } },
    })),
    { ordered: false },
  );
  // Within one minute this updates the same snapshot, so it ends with the latest prices.
  await PriceSnapshot.updateOne(
    { time: startOfMinute(now) },
    { $set: { prices: Object.fromEntries(moved.map((s) => [s.symbol, s.pricePaise])) } },
    { upsert: true },
  );
  return moved;
}

// Gives the charts something to show at first: one day of made-up prices, one every
// 5 minutes, worked out backwards from the current price. Does nothing if there is history.
export async function fillPriceHistory(now = Date.now()) {
  await PriceSnapshot.init();
  if (await PriceSnapshot.exists({})) return;

  const stocks = await Stock.find().lean();
  if (stocks.length === 0) return;
  const prices = Object.fromEntries(stocks.map((stock) => [stock.symbol, stock.pricePaise]));

  const snapshots = [];
  for (let minutesAgo = 5; minutesAgo <= 24 * 60; minutesAgo += 5) {
    for (const stock of stocks) {
      prices[stock.symbol] = nextPrice(prices[stock.symbol], stock.previousClosePaise);
    }
    snapshots.push({ time: startOfMinute(now - minutesAgo * MINUTE), prices: { ...prices } });
  }

  try {
    await PriceSnapshot.insertMany(snapshots, { ordered: false });
  } catch (error) {
    // 11000 means the time is taken: another copy of the server filled it at the same moment.
    if (error.code !== 11000) throw error;
  }
}

// Oldest first, as { time, pricePaise }, with time in seconds.
export async function getHistory(symbol) {
  const field = `prices.${symbol}`;
  const snapshots = await PriceSnapshot.find({ [field]: { $exists: true } })
    .select(`time ${field}`)
    .sort({ time: -1 })
    .limit(HISTORY_POINTS)
    .lean();

  return snapshots
    .reverse()
    .map(({ time, prices }) => ({ time: time.getTime() / 1000, pricePaise: prices[symbol] }));
}


// The latest prices of every stock at once, oldest first, for the small charts on the
// Markets page. Gives { TCS: [312400, 312650, …], INFY: […] }.
export async function getTrends(exchange) {
  const snapshots = await PriceSnapshot.find().sort({ time: -1 }).limit(TREND_POINTS).lean();

  const trends = {};
  for (const { prices } of snapshots.reverse()) {
    for (const [symbol, paise] of Object.entries(prices)) {
      trends[symbol] ??= []; // start an empty list the first time a stock appears
      trends[symbol].push(priceOn[exchange](paise));
    }
  }
  return trends;
}
