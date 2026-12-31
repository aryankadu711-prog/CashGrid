import { beforeEach, describe, expect, it } from 'vitest';
import { DailyPrice } from '../src/models/dailyPrice.model.js';
import { PriceSnapshot } from '../src/models/priceSnapshot.model.js';
import { Stock } from '../src/models/stock.model.js';
import {
  fillDailyPrices,
  getDailyCandles,
  makeCandles,
  saveFinishedDays,
} from '../src/services/dailyPrice.service.js';
import { movePrices } from '../src/services/price.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();

const at = (text) => Date.parse(`${text}+05:30`); // a time in India
const NOON = at('2026-12-31T12:00:00'); // a Thursday
const snapshot = (time, TCS) => PriceSnapshot.create({ time: at(time), prices: { TCS } });

beforeEach(() =>
  Stock.create({ symbol: 'TCS', name: 'TCS', pricePaise: 300_000, previousClosePaise: 290_000 }),
);

it('makes candles that join up, with the highest and lowest at the edges', () => {
  const candles = makeCandles(290_000, 1300);
  expect(candles[0].close).toBe(290_000);
  candles.forEach(({ open, high, low, close }, i) => {
    expect(high).toBeGreaterThanOrEqual(Math.max(open, close));
    expect(low).toBeLessThanOrEqual(Math.min(open, close));
    expect(low).toBeGreaterThan(0);
    if (i > 0) expect(close).toBe(candles[i - 1].open);
  });
});

it('fills five years of weekdays once, up to yesterday', async () => {
  await Promise.all([fillDailyPrices(NOON), fillDailyPrices(NOON)]);
  await fillDailyPrices(NOON);

  const candles = await getDailyCandles('TCS', NOON);
  expect(candles.length).toBeGreaterThan(1290);
  expect(candles.at(-1)).toMatchObject({ time: '2026-12-30', close: 290_000 });
  expect(candles[0].time.slice(0, 7)).toBe('2022-01');
  expect(candles.every(({ time }) => ![0, 6].includes(new Date(time).getUTCDay()))).toBe(true);
});

describe('finished days', () => {
  it('become one candle each, and today stays open', async () => {
    await snapshot('2026-12-30T10:00', 100);
    await snapshot('2026-12-30T11:00', 130);
    await snapshot('2026-12-30T12:00', 90);
    await snapshot('2026-12-30T23:59', 110);
    await snapshot('2026-12-31T00:00', 111);
    await saveFinishedDays(NOON);
    await saveFinishedDays(NOON);

    expect(await DailyPrice.countDocuments()).toBe(1);
    expect(await getDailyCandles('TCS', NOON)).toEqual([
      { time: '2026-12-30', open: 100, high: 130, low: 90, close: 110 },
      { time: '2026-12-31', open: 111, high: 111, low: 111, close: 111 },
    ]);
  });

  it('are saved by the first price move after midnight', async () => {
    await movePrices(at('2026-12-31T23:58:00'));
    expect(await DailyPrice.countDocuments()).toBe(0);
    await movePrices(at('2027-01-01T00:01:00'));
    expect((await DailyPrice.find()).map(({ day }) => day)).toEqual(['2026-12-31']);
  });
});

it('sends the candles of the chosen exchange', async () => {
  await fillDailyPrices();
  const asha = await newUser('asha');
  const load = (path) => asha.get(`/api/stocks/${path}`);

  const { body } = await load('tcs/candles?exchange=BSE');
  expect(body.exchange).toBe('BSE');
  expect(body.candles.every(({ open, high, low, close }) => high >= Math.max(open, close) && low <= Math.min(open, close))).toBe(true);
  expect((await load('TCS/candles')).status).toBe(400);
  expect((await load('NOPE/candles?exchange=NSE')).status).toBe(404);
});
