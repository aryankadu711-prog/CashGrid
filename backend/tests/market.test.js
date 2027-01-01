import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { PriceSnapshot } from '../src/models/priceSnapshot.model.js';
import { Stock } from '../src/models/stock.model.js';
import { User } from '../src/models/user.model.js';
import { Watchlist } from '../src/models/watchlist.model.js';
import { bsePrice, pricesOf } from '../src/services/exchange.service.js';
import { addMissingStocks } from '../src/services/stock.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();
beforeEach(addMissingStocks);

const symbols = async (agent) => (await agent.get('/api/watchlist')).body.lists[0].symbols;

it.each([
  ['get', '/api/stocks'],
  ['get', '/api/stocks/trends?exchange=NSE'],
  ['get', '/api/watchlist'],
  ['patch', '/api/watchlist/1'],
  ['put', '/api/watchlist/1/TCS'],
  ['delete', '/api/watchlist/1/TCS'],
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

    expect((await asha.put('/api/watchlist/1/TCS')).status).toBe(204);
    await asha.put('/api/watchlist/1/infy');
    expect(await symbols(asha)).toEqual(['TCS', 'INFY']);

    expect((await asha.delete('/api/watchlist/1/TCS')).status).toBe(204);
    expect(await symbols(asha)).toEqual(['INFY']);
  });

  it('holds each stock once, even when requests arrive together', async () => {
    const asha = await newUser('asha');
    const all = await Promise.all(
      ['TCS', 'TCS', 'INFY', 'ITC', 'TCS'].map((symbol) => asha.put(`/api/watchlist/1/${symbol}`)),
    );

    expect(all.map((res) => res.status)).toEqual([204, 204, 204, 204, 204]);
    expect((await symbols(asha)).sort()).toEqual(['INFY', 'ITC', 'TCS']);
  });

  it('refuses an unknown stock', async () => {
    const res = await (await newUser('asha')).put('/api/watchlist/1/NOPE');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Stock not found');
  });

  it('is separate for each user', async () => {
    const asha = await newUser('asha');
    const ravi = await newUser('ravi');
    await asha.put('/api/watchlist/1/TCS');

    expect(await symbols(ravi)).toEqual([]);
    await ravi.delete('/api/watchlist/1/TCS');
    expect(await symbols(asha)).toEqual(['TCS']);
  });

  it('has five lists, each with its own name and stocks', async () => {
    const asha = await newUser('asha');
    const lists = async () => (await asha.get('/api/watchlist')).body.lists;
    expect((await lists()).map((list) => list.name)).toEqual(['List 1', 'List 2', 'List 3', 'List 4', 'List 5']);

    expect((await asha.patch('/api/watchlist/2').send({ name: ' Banks ' })).status).toBe(204);
    await asha.put('/api/watchlist/2/SBIN');
    await asha.put('/api/watchlist/5/SBIN'); // a stock can be in more than one list
    await asha.delete('/api/watchlist/5/SBIN');
    expect(await lists()).toMatchObject([
      { number: 1, symbols: [] },
      { number: 2, name: 'Banks', symbols: ['SBIN'] },
      { symbols: [] },
      { symbols: [] },
      { number: 5, symbols: [] },
    ]);
  });

  it('adds a stock to all lists and removes it from all', async () => {
    const asha = await newUser('asha');
    const all = async () => (await asha.get('/api/watchlist')).body.lists.map((list) => list.symbols);
    await asha.put('/api/watchlist/3/TCS');
    expect((await asha.put('/api/watchlist/all/TCS')).status).toBe(204);
    expect(await all()).toEqual(Array(5).fill(['TCS']));
    await asha.put('/api/watchlist/2/ITC');
    await asha.delete('/api/watchlist/all/TCS');
    expect(await all()).toEqual([[], ['ITC'], [], [], []]);
    expect((await asha.patch('/api/watchlist/all').send({ name: 'x' })).status).toBe(404);
  });

  it('refuses a wrong name or number', async () => {
    const asha = await newUser('asha');
    for (const name of ['', '   ', 'x'.repeat(21), 'list 2']) {
      const res = await asha.patch('/api/watchlist/1').send({ name });
      expect(res.status).toBe(400);
      expect(res.body.fields.name).toBeTruthy();
    }
    expect((await asha.patch('/api/watchlist/1').send({ name: 'LIST 1' })).status).toBe(204); // its own name
    for (const number of ['0', '6', '01', 'x']) {
      expect((await asha.put(`/api/watchlist/${number}/TCS`)).status).toBe(404);
    }
  });

  it('keeps an old watchlist as the first list', async () => {
    const asha = await newUser('asha');
    const [user, stock] = [await User.findOne(), await Stock.findOne({ symbol: 'ITC' })];
    await Watchlist.collection.insertOne({ user: user._id, stocks: [stock._id] }); // as saved before
    await Promise.all([asha.put('/api/watchlist/1/TCS'), asha.get('/api/watchlist'), asha.put('/api/watchlist/1/INFY')]);
    expect((await symbols(asha)).sort()).toEqual(['INFY', 'ITC', 'TCS']);
    await asha.delete('/api/watchlist/1/ITC');
    expect((await symbols(asha)).sort()).toEqual(['INFY', 'TCS']); // and it does not come back
  });
});
