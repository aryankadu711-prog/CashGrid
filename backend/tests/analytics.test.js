import request from 'supertest';
import { expect, it } from 'vitest';
import { app } from '../src/app.js';
import { DailyPrice } from '../src/models/dailyPrice.model.js';
import { Order } from '../src/models/order.model.js';
import { Stock } from '../src/models/stock.model.js';
import { replay } from '../src/services/analytics.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();

const DAY = 24 * 60 * 60 * 1000;
const START = 1_00_00_000; // ₹1,00,000 in paise
const order = (side, quantity, pricePaise, day, symbol = 'TCS') => ({
  _id: `${side} ${day}`,
  side,
  quantity,
  pricePaise,
  stock: { symbol, name: symbol },
  createdAt: new Date(`${day}T12:00:00+05:30`),
});
const candle = (close) => ({ open: close, high: close, low: close, close });

it('follows the total value day by day', () => {
  const orders = [order('BUY', 10, 100, '2026-12-28'), order('SELL', 4, 150, '2026-12-30')];
  const days = [
    { day: '2026-12-28', prices: { TCS: 110 } },
    { day: '2026-12-29', prices: {} }, // no price saved, so it stays at 110
    { day: '2026-12-30', prices: { TCS: 140 } },
  ];
  const { values, sales } = replay(orders, days, 5000);

  expect(values).toEqual([
    { day: '2026-12-28', valuePaise: 4000 + 10 * 110 },
    { day: '2026-12-29', valuePaise: 4000 + 10 * 110 },
    { day: '2026-12-30', valuePaise: 4600 + 6 * 140 },
  ]);
  expect(sales).toHaveLength(1);
  expect(sales[0]).toMatchObject({ symbol: 'TCS', quantity: 4, profitPaise: 200, profitShare: 0.5 });
});

it('compares each sale with the average price paid', () => {
  const orders = [
    order('BUY', 1, 100, '2026-12-28'),
    order('BUY', 1, 200, '2026-12-28'),
    order('SELL', 1, 120, '2026-12-28'), // the average was 150
    order('SELL', 1, 180, '2026-12-28'),
  ];
  const { values, sales } = replay(orders, [{ day: '2026-12-28', prices: { TCS: 500 } }], 1000);
  expect(sales.map((sale) => sale.profitPaise)).toEqual([-30, 30]);
  expect(values[0].valuePaise).toBe(1000); // nothing left, so the price no longer matters
});

it('counts an order after a missing day on the next day', () => {
  const orders = [order('BUY', 1, 100, '2026-12-26')]; // a Saturday
  expect(replay(orders, [{ day: '2026-12-28', prices: { TCS: 130 } }], 100).values).toEqual([
    { day: '2026-12-28', valuePaise: 130 },
  ]);
});

it('sends the analytics of the logged-in user only', async () => {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
  await Stock.create({ symbol: 'TCS', name: 'TCS', pricePaise: 300_000, previousClosePaise: 1 });
  const [asha, ravi] = [await newUser('asha'), await newUser('ravi')];
  const trade = (side, quantity) => asha.post('/api/orders').send({ side, symbol: 'TCS', quantity, exchange: 'NSE' });
  await trade('BUY', 2);

  // Move that order to two days ago, and save the closing price of each day since.
  await Order.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 2 * DAY) } });
  await DailyPrice.create(
    { day: day.format(Date.now() - 3 * DAY), candles: { TCS: candle(1) } }, // before the first order
    { day: day.format(Date.now() - 2 * DAY), candles: { TCS: candle(310_000) } },
    { day: day.format(Date.now() - DAY), candles: { TCS: candle(290_000) } },
  );
  await Stock.updateOne({ symbol: 'TCS' }, { pricePaise: 350_000 });
  await trade('SELL', 1);

  const { body } = await asha.get('/api/analytics');
  expect(body).toMatchObject({ startPaise: START, salesProfitPaise: 50_000, buys: 1 });
  expect(body.values.map((value) => value.valuePaise - START)).toEqual([20_000, -20_000, 100_000]);
  expect(body.mostTraded).toEqual({ symbol: 'TCS', name: 'TCS', orders: 2 });

  const empty = (await ravi.get('/api/analytics')).body;
  expect(empty).toMatchObject({ startPaise: START, sales: [], buys: 0, mostTraded: null });
  expect(empty.values).toEqual([{ day: day.format(Date.now()), valuePaise: START }]);
  expect((await request(app).get('/api/analytics')).status).toBe(401);
});
