import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { PriceSnapshot } from '../src/models/priceSnapshot.model.js';
import { Stock } from '../src/models/stock.model.js';
import { bsePrice, pricesOf } from '../src/services/exchange.service.js';
import { addMissingStocks } from '../src/services/stock.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();
beforeEach(addMissingStocks);

const symbols = async (agent) => (await agent.get('/api/watchlist')).body.symbols;

it.each([
  ['get', '/api/stocks'],
  ['get', '/api/stocks/trends?exchange=NSE'],
  ['get', '/api/watchlist'],
  ['put', '/api/watchlist/TCS'],
  ['delete', '/api/watchlist/TCS'],
])('refuses a visitor: %s %s', async (method, url) => {
  expect((await request(app)[method](url)).status).toBe(401);
});

describe('stocks', () => {
  it('lists them in order, with prices in whole paise', async () => {
    const { body } = await (await newUser('asha')).get('/api/stocks');
    const names = body.stocks.map((stock) => stock.symbol);

    expect(names).toEqual([...names].sort());
    expect(body.stocks.find((stock) => stock.symbol === 'TCS')).toEqual({
      symbol: 'TCS',
      name: 'Tata Consultancy Services',
      sector: 'IT',
      prices: pricesOf({ pricePaise: 312400, previousClosePaise: 315860 }),
    });
    expect(body.stocks.every((stock) => Number.isInteger(stock.prices.BSE.pricePaise))).toBe(true);
  });

  it('keeps current prices when the server restarts', async () => {
    const count = await Stock.countDocuments();
    await Stock.updateOne({ symbol: 'TCS' }, { pricePaise: 999 });
    await addMissingStocks();

    expect((await Stock.findOne({ symbol: 'TCS' })).pricePaise).toBe(999);
    expect(await Stock.countDocuments()).toBe(count);
  });
});

describe('sectors', () => {
  it('are filled in for stocks saved before sectors existed', async () => {
    await Stock.updateOne({ symbol: 'TCS' }, { $unset: { sector: 1 } });
    await addMissingStocks();

    expect((await Stock.findOne({ symbol: 'TCS' })).sector).toBe('IT');
    expect(await Stock.countDocuments({ sector: null })).toBe(0);
  });
});

describe('trends', () => {
  const minute = (number, prices) => ({ time: new Date(number * 60_000), prices });

  it('gives the latest prices of every stock, oldest first', async () => {
    await PriceSnapshot.create(minute(2, { TCS: 200, ITC: 50 }), minute(1, { TCS: 100 }));
    const { body } = await (await newUser('asha')).get('/api/stocks/trends?exchange=NSE');

    expect(body).toEqual({ exchange: 'NSE', trends: { TCS: [100, 200], ITC: [50] } });
  });

  it('uses the chosen exchange, and refuses an unknown one', async () => {
    await PriceSnapshot.create(minute(1, { TCS: 312_400 }));
    const asha = await newUser('asha');

    const { body } = await asha.get('/api/stocks/trends?exchange=BSE');
    expect(body.trends.TCS).toEqual([bsePrice(312_400)]);
    expect((await asha.get('/api/stocks/trends?exchange=XYZ')).status).toBe(400);
  });
});

describe('watchlist', () => {
  it('starts empty, then adds and removes stocks', async () => {
    const asha = await newUser('asha');
    expect(await symbols(asha)).toEqual([]);

    expect((await asha.put('/api/watchlist/TCS')).status).toBe(204);
    await asha.put('/api/watchlist/infy');
    expect(await symbols(asha)).toEqual(['TCS', 'INFY']);

    expect((await asha.delete('/api/watchlist/TCS')).status).toBe(204);
    expect(await symbols(asha)).toEqual(['INFY']);
  });

  it('holds each stock once, even when requests arrive together', async () => {
    const asha = await newUser('asha');
    const all = await Promise.all(
      ['TCS', 'TCS', 'INFY', 'ITC', 'TCS'].map((symbol) => asha.put(`/api/watchlist/${symbol}`)),
    );

    expect(all.map((res) => res.status)).toEqual([204, 204, 204, 204, 204]);
    expect((await symbols(asha)).sort()).toEqual(['INFY', 'ITC', 'TCS']);
  });

  it('refuses an unknown stock', async () => {
    const res = await (await newUser('asha')).put('/api/watchlist/NOPE');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Stock not found');
  });

  it('is separate for each user', async () => {
    const asha = await newUser('asha');
    const ravi = await newUser('ravi');
    await asha.put('/api/watchlist/TCS');

    expect(await symbols(ravi)).toEqual([]);
    await ravi.delete('/api/watchlist/TCS');
    expect(await symbols(asha)).toEqual(['TCS']);
  });
});
