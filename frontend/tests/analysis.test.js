import { expect, it } from 'vitest';
import { analyse, changeOver, movingAverage, withLiveCandle } from '../src/lib/analysis.js';
import { lastMonths, monthsBefore } from '../src/lib/ranges.js';

const DAY = 24 * 60 * 60 * 1000;
const candle = (time, close) => ({ time, open: close, high: close + 5, low: close - 5, close });

// One candle a day, ending on 2026-12-31. closeOf gives the price of day 0, 1, 2 and so on.
const days = (count, closeOf) =>
  Array.from({ length: count }, (_, i) => {
    const time = new Date(Date.parse('2026-12-31') - (count - 1 - i) * DAY).toISOString().slice(0, 10);
    return candle(time, closeOf(i));
  });

it('counts months back, also from the end of a long month', () => {
  expect(monthsBefore('2026-12-31', 12)).toBe('2025-12-31');
  expect(monthsBefore('2026-03-31', 1)).toBe('2026-02-28');
  expect(monthsBefore('2026-01-15', 6)).toBe('2025-07-15');
});

it('cuts a period and works out its change', () => {
  const candles = days(400, (i) => 1000 + i);
  expect(lastMonths(candles, 1)[0].time).toBe('2026-11-30');
  expect(changeOver(candles, 1)).toBeCloseTo(31 / 1368);
  expect(lastMonths([], 1)).toEqual([]);
});

it('averages the last days, starting when there are enough', () => {
  const candles = [10, 20, 30, 60].map((close, i) => candle(`2026-12-0${i + 1}`, close));
  expect(movingAverage(candles, 3)).toEqual([
    { time: '2026-12-03', value: 20 },
    { time: '2026-12-04', value: (20 + 30 + 60) / 3 },
  ]);
});

it('puts the live price in the candle of today', () => {
  const noon = Date.parse('2026-12-31T12:00:00+05:30');
  const past = [candle('2026-12-30', 100)];
  const started = withLiveCandle(past, 120, noon);
  expect(started.at(-1)).toEqual({ time: '2026-12-31', open: 120, high: 120, low: 120, close: 120 });

  const moved = withLiveCandle(started, 90, noon);
  expect(moved).toHaveLength(2);
  expect(moved.at(-1)).toEqual({ time: '2026-12-31', open: 120, high: 120, low: 90, close: 90 });
});

it('names the trend, and finds the place in the past year', () => {
  const up = analyse(days(400, (i) => 1000 + i));
  expect(up.trend).toBe('up');
  expect(up.high).toBe(1404);
  expect(up.place).toBeGreaterThan(0.98);

  const down = analyse(days(400, (i) => 2000 - i));
  expect(down.trend).toBe('down');
  expect(down.place).toBeLessThan(0.02);

  expect(analyse(days(400, () => 1000))).toMatchObject({ trend: 'mixed', typicalMove: 0, place: 0.5 });
  expect(analyse(days(199, () => 1000))).toBeNull();
});
