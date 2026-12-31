import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { Holding } from '../src/models/holding.model.js';
import { Order } from '../src/models/order.model.js';
import { Stock } from '../src/models/stock.model.js';
import { bsePrice, pricesOf } from '../src/services/exchange.service.js';
import { newUser, useDatabase } from './helpers/db.js';

const START = 1_00_00_000; // ₹1,00,000 in paise

useDatabase();

beforeEach(() =>
  Stock.create([
    { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', pricePaise: 300_000, previousClosePaise: 1 },
    { symbol: 'ITC', name: 'ITC', pricePaise: 40_000, previousClosePaise: 1 },
  ]),
);

const setPrice = (symbol, pricePaise) => Stock.updateOne({ symbol }, { pricePaise });
const trade = (agent, side, symbol, quantity, exchange = 'NSE') =>
  agent.post('/api/orders').send({ side, symbol, quantity, exchange });
const cash = async (agent) => (await agent.get('/api/auth/me')).body.user.cashPaise;
const holdings = async (agent) => (await agent.get('/api/holdings')).body.holdings;

it.each([
  ['get', '/api/orders'],
  ['post', '/api/orders'],
  ['get', '/api/holdings'],
])('refuses a visitor: %s %s', async (method, url) => {
  expect((await request(app)[method](url)).status).toBe(401);
});

describe('buying', () => {
  it('takes the cash and adds the shares', async () => {
    const asha = await newUser('asha');
    const res = await trade(asha, 'BUY', 'TCS', 3);

    expect(res.status).toBe(201);
    expect(res.body.cashPaise).toBe(START - 900_000);
    expect(res.body.order).toMatchObject({ symbol: 'TCS', side: 'BUY', quantity: 3, pricePaise: 300_000 });
    expect(await cash(asha)).toBe(START - 900_000);
    expect(await holdings(asha)).toEqual([
      {
        symbol: 'TCS',
        name: 'Tata Consultancy Services',
        sector: 'IT',
        prices: pricesOf({ pricePaise: 300_000, previousClosePaise: 1 }),
        quantity: 3,
        investedPaise: 900_000,
      },
    ]);
  });

  it('adds up what was paid when the price changes between orders', async () => {
    const asha = await newUser('asha');
    await trade(asha, 'BUY', 'ITC', 2);
    await setPrice('ITC', 50_000);
    await trade(asha, 'BUY', 'ITC', 1);

    expect((await holdings(asha))[0]).toMatchObject({ quantity: 3, investedPaise: 130_000 });
  });

  it('allows spending the last paisa, and nothing more', async () => {
    const asha = await newUser('asha');
    expect((await trade(asha, 'BUY', 'ITC', 250)).body.cashPaise).toBe(0);

    const res = await trade(asha, 'BUY', 'ITC', 1);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You do not have enough cash for this order');
    expect(await Order.countDocuments()).toBe(1);
  });

  it('never overspends when orders arrive together', async () => {
    const asha = await newUser('asha');
    // Each costs ₹30,000, so only three of the five fit in ₹1,00,000.
    const all = await Promise.all(Array.from({ length: 5 }, () => trade(asha, 'BUY', 'TCS', 10)));

    expect(all.map((res) => res.status).sort()).toEqual([201, 201, 201, 400, 400]);
    expect(await cash(asha)).toBe(START - 9_000_000);
    expect((await holdings(asha))[0].quantity).toBe(30);
  });

  it('gives the cash back if a later step fails', async () => {
    const asha = await newUser('asha');
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    vi.spyOn(Order, 'create').mockRejectedValueOnce(new Error('disk full'));

    expect((await trade(asha, 'BUY', 'TCS', 1)).status).toBe(500);
    expect(await cash(asha)).toBe(START);
    expect(await Holding.countDocuments()).toBe(0);
  });
});

describe('selling', () => {
  it('pays the current price and keeps the average cost of the rest', async () => {
    const asha = await newUser('asha');
    await trade(asha, 'BUY', 'ITC', 4);
    await setPrice('ITC', 60_000);
    const res = await trade(asha, 'SELL', 'ITC', 1);

    expect(res.body.cashPaise).toBe(START - 160_000 + 60_000);
    expect((await holdings(asha))[0]).toMatchObject({ quantity: 3, investedPaise: 120_000 });
  });

  it('removes the holding when everything is sold', async () => {
    const asha = await newUser('asha');
    await trade(asha, 'BUY', 'ITC', 2);
    await trade(asha, 'SELL', 'ITC', 2);

    expect(await holdings(asha)).toEqual([]);
    expect(await cash(asha)).toBe(START);
  });

  it('refuses to sell more than the user owns', async () => {
    const asha = await newUser('asha');
    expect((await trade(asha, 'SELL', 'ITC', 1)).body.error).toBe('You do not own this stock');

    await trade(asha, 'BUY', 'ITC', 2);
    const res = await trade(asha, 'SELL', 'ITC', 3);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You only own 2');
  });

  it('sells the same shares only once when orders arrive together', async () => {
    const asha = await newUser('asha');
    await trade(asha, 'BUY', 'ITC', 5);
    const all = await Promise.all(Array.from({ length: 4 }, () => trade(asha, 'SELL', 'ITC', 5)));

    expect(all.map((res) => res.status).sort()).toEqual([201, 400, 400, 400]);
    expect(await cash(asha)).toBe(START);
  });
});

it.each([
  [{ quantity: 0 }, 'quantity'],
  [{ quantity: -5 }, 'quantity'],
  [{ quantity: 1.5 }, 'quantity'],
  [{ quantity: '5' }, 'quantity'],
  [{ side: 'GIFT' }, 'side'],
  [{ exchange: 'NYSE' }, 'exchange'],
  [{ exchange: undefined }, 'exchange'],
  [{ symbol: { $ne: '' } }, 'symbol'],
])('refuses a bad order: %j', async (change, field) => {
  const asha = await newUser('asha');
  const res = await asha.post('/api/orders').send({ symbol: 'ITC', exchange: 'NSE', side: 'BUY', quantity: 1, ...change });

  expect(res.status).toBe(400);
  expect(Object.keys(res.body.fields)).toEqual([field]);
});

it('ignores a price sent by the browser and refuses an unknown stock', async () => {
  const asha = await newUser('asha');
  const res = await asha
    .post('/api/orders')
    .send({ symbol: 'TCS', exchange: 'NSE', side: 'BUY', quantity: 1, pricePaise: 1 });
  expect(res.body.order.pricePaise).toBe(300_000);

  expect((await trade(asha, 'BUY', 'NOPE', 1)).status).toBe(404);
});

it('buys at the NSE price and sells the same shares at the BSE price', async () => {
  const asha = await newUser('asha');
  await trade(asha, 'BUY', 'TCS', 2, 'NSE');
  const res = await trade(asha, 'SELL', 'TCS', 2, 'BSE');

  const bse = bsePrice(300_000);
  expect(bse).not.toBe(300_000);
  expect(res.body.order).toMatchObject({ exchange: 'BSE', pricePaise: bse });
  expect(res.body.cashPaise).toBe(START - 600_000 + 2 * bse);
  expect(await holdings(asha)).toEqual([]);
  expect((await asha.get('/api/orders')).body.orders.map((order) => order.exchange)).toEqual(['BSE', 'NSE']);
});

it('counts orders from before BSE was added as NSE', async () => {
  const asha = await newUser('asha');
  await trade(asha, 'BUY', 'ITC', 1);
  await Order.collection.updateMany({}, { $unset: { exchange: '' } });
  expect((await asha.get('/api/orders')).body.orders[0].exchange).toBe('NSE');
});

it('lists orders newest first, only for their owner', async () => {
  const asha = await newUser('asha');
  const ravi = await newUser('ravi');
  await trade(asha, 'BUY', 'ITC', 2);
  await trade(asha, 'SELL', 'ITC', 1);

  const { orders } = (await asha.get('/api/orders')).body;
  expect(orders.map((order) => order.side)).toEqual(['SELL', 'BUY']);
  expect((await ravi.get('/api/orders')).body.orders).toEqual([]);
  expect(await holdings(ravi)).toEqual([]);
});
