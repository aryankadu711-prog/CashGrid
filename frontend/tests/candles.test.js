import { expect, it } from 'vitest';
import { toCandles } from '../src/lib/candles.js';

it('groups prices into candles', () => {
  const points = [
    { time: 900, pricePaise: 100 },
    { time: 1200, pricePaise: 130 },
    { time: 1500, pricePaise: 90 },
    { time: 1799, pricePaise: 110 },
    { time: 1800, pricePaise: 120 }, // 15 minutes after the first, so a new candle
  ];
  expect(toCandles(points, 900)).toEqual([
    { time: 900, open: 100, high: 130, low: 90, close: 110 },
    { time: 1800, open: 120, high: 120, low: 120, close: 120 },
  ]);
});

it('gives no candles when there are no prices', () => {
  expect(toCandles([], 900)).toEqual([]);
});
