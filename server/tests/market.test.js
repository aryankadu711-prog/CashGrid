import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Stock } from '../src/models/Stock.js';
import { addMissingStocks } from '../src/services/stock.service.js';
import { useDatabase } from './helpers/db.js';

useDatabase();
beforeEach(addMissingStocks);

async function newUser(name) {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/signup')
    .send({ name, email: `${name}@example.com`, password: 'correct horse' });
  return agent;
}

const symbols = async (agent) => (await agent.get('/api/watchlist')).body.symbols;

it.each([
  ['get', '/api/stocks'],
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
      pricePaise: 312400,
      previousClosePaise: 315860,
    });
    expect(body.stocks.every((stock) => Number.isInteger(stock.pricePaise))).toBe(true);
  });

  it('keeps current prices when the server restarts', async () => {
    const count = await Stock.countDocuments();
    await Stock.updateOne({ symbol: 'TCS' }, { pricePaise: 999 });
    await addMissingStocks();

    expect((await Stock.findOne({ symbol: 'TCS' })).pricePaise).toBe(999);
    expect(await Stock.countDocuments()).toBe(count);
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
