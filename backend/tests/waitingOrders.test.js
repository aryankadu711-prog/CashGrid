import { createServer } from 'node:http';
import request from 'supertest';
import { io as connect } from 'socket.io-client';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Stock } from '../src/models/stock.model.js';
import { startPriceFeed } from '../src/services/priceFeed.service.js';
import { bsePrice } from '../src/services/exchange.service.js';
import { fillWaitingOrders, isReached } from '../src/services/waitingOrder.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();

const START = 1_00_00_000; // ₹1,00,000 in paise
let asha;

beforeEach(async () => {
  await Stock.create({ symbol: 'ITC', name: 'ITC', pricePaise: 40_000, previousClosePaise: 40_000 });
  asha = await newUser('asha');
});

const buyNow = (quantity, exits) =>
  asha.post('/api/orders').send({ symbol: 'ITC', exchange: 'NSE', side: 'BUY', quantity, ...exits });
const wait = (side, kind, quantity, pricePaise, more) =>
  asha.post('/api/orders/waiting').send({ symbol: 'ITC', exchange: 'NSE', side, kind, quantity, pricePaise, ...more });
const list = async () => (await asha.get('/api/orders/waiting')).body;
const owned = async () => (await asha.get('/api/holdings')).body.holdings[0]?.quantity ?? 0;
const cash = async () => (await asha.get('/api/auth/me')).body.user.cashPaise;

// Sets the price and lets the server look at the waiting orders, as it does every few seconds.
async function moveTo(pricePaise) {
  await Stock.updateOne({ symbol: 'ITC' }, { pricePaise });
  return fillWaitingOrders(await Stock.find().lean());
}

it.each([
  ['BUY', 'LIMIT', [99, 100], [101]],
  ['SELL', 'LIMIT', [100, 101], [99]],
  ['SELL', 'STOP', [99, 100], [101]],
])('knows when the price is reached: %s %s', (side, kind, yes, no) => {
  const order = { side, kind, pricePaise: 100 };
  expect(yes.every((price) => isReached(order, price))).toBe(true);
  expect(no.some((price) => isReached(order, price))).toBe(false);
});

describe('waiting orders', () => {
  it('buy when the price falls to the limit, at the price of that moment', async () => {
    expect((await wait('BUY', 'LIMIT', 2, 39_000)).status).toBe(201);
    await moveTo(39_001);
    expect(await owned()).toBe(0);
    expect(await cash()).toBe(START);

    const closed = await moveTo(38_900);
    expect(closed).toHaveLength(1);
    expect(closed[0].cashPaise).toBe(START - 77_800);
    expect(await owned()).toBe(2);
    expect((await asha.get('/api/orders')).body.orders[0]).toMatchObject({ side: 'BUY', pricePaise: 38_900 });
    expect(await list()).toMatchObject({ waiting: [], finished: [{ status: 'DONE', filledPaise: 38_900 }] });

    await moveTo(38_000);
    expect(await owned()).toBe(2); // only once
  });

  it('sell for more, or stop a loss', async () => {
    await buyNow(4);
    await wait('SELL', 'LIMIT', 1, 41_000);
    await wait('SELL', 'STOP', 1, 39_000);
    await moveTo(40_500);
    expect(await owned()).toBe(4);
    await moveTo(41_000);
    expect(await owned()).toBe(3);
    await moveTo(38_500);
    expect(await owned()).toBe(2);
  });

  it('use the price of their own exchange', async () => {
    const price = [39_001, 39_002, 39_003, 39_050, 39_060].find((nse) => bsePrice(nse) < nse);
    await wait('BUY', 'LIMIT', 1, bsePrice(price));
    await wait('BUY', 'LIMIT', 1, bsePrice(price), { exchange: 'BSE' });
    await moveTo(price);
    expect((await list()).waiting.map((order) => order.exchange)).toEqual(['NSE']);
  });

  it('are filled once when two servers look at the same moment', async () => {
    await wait('BUY', 'LIMIT', 1, 39_000);
    await Stock.updateOne({}, { pricePaise: 39_000 });
    const moved = await Stock.find().lean();
    const closed = await Promise.all([fillWaitingOrders(moved), fillWaitingOrders(moved)]);
    expect(closed.flat()).toHaveLength(1);
    expect(await owned()).toBe(1);
  });

  it('fail with a reason when the cash or the shares are gone', async () => {
    await wait('BUY', 'LIMIT', 200, 39_000);
    await buyNow(120);
    await wait('SELL', 'STOP', 120, 38_000);
    await asha.post('/api/orders').send({ symbol: 'ITC', exchange: 'NSE', side: 'SELL', quantity: 40 });

    await moveTo(37_000);
    const { waiting, finished } = await list();
    expect(waiting).toEqual([]);
    expect(finished.map(({ status, reason }) => [status, reason]).sort()).toEqual([
      ['FAILED', 'You do not have enough cash for this order'],
      ['FAILED', 'You only own 80'],
    ]);
    expect(await owned()).toBe(80);
  });

  it('can be cancelled, but only by their owner', async () => {
    const { id } = (await wait('BUY', 'LIMIT', 1, 39_000)).body.waiting;
    const ravi = await newUser('ravi');
    expect((await ravi.delete(`/api/orders/waiting/${id}`)).status).toBe(404);
    expect((await ravi.get('/api/orders/waiting')).body.waiting).toEqual([]);
    expect((await asha.delete('/api/orders/waiting/nonsense')).status).toBe(404);
    expect((await asha.delete(`/api/orders/waiting/${id}`)).status).toBe(204);
    await moveTo(38_000);
    expect(await owned()).toBe(0);
    expect((await request(app).get('/api/orders/waiting')).status).toBe(401);
  });

  it('refuse what cannot work', async () => {
    expect((await wait('BUY', 'LIMIT', 1000, 39_000)).body.error).toMatch(/enough cash/);
    expect((await wait('SELL', 'LIMIT', 1, 41_000)).body.error).toBe('You do not own this stock');
    expect((await wait('BUY', 'STOP', 1, 41_000)).status).toBe(400);
    expect((await wait('BUY', 'LIMIT', 1, 0.5)).body.fields.pricePaise).toBeTruthy();
    expect((await wait('BUY', 'LIMIT', 1, 39_000, { stopPaise: 39_500 })).body.fields.stopPaise).toBeTruthy();
    await buyNow(1);
    expect((await wait('SELL', 'STOP', 1, 40_000)).body.fields.pricePaise).toMatch(/below the price now/);
    expect((await list()).waiting).toEqual([]);
  });
});

describe('a stop-loss with a target', () => {
  it('starts after buying, and one cancels the other', async () => {
    await buyNow(3, { stopPaise: 38_000, targetPaise: 42_000 });
    expect((await list()).waiting.map(({ kind, pricePaise, isPair }) => [kind, pricePaise, isPair]).sort()).toEqual([
      ['LIMIT', 42_000, true],
      ['STOP', 38_000, true],
    ]);

    await moveTo(42_500);
    expect(await owned()).toBe(0);
    expect((await list()).finished.map(({ kind, status }) => [kind, status]).sort()).toEqual([
      ['LIMIT', 'DONE'],
      ['STOP', 'CANCELLED'],
    ]);
  });

  it('also follows a limit order, once it has bought', async () => {
    await wait('BUY', 'LIMIT', 2, 39_000, { stopPaise: 38_000, targetPaise: 41_000 });
    expect((await list()).waiting).toHaveLength(1);
    await moveTo(39_000);
    expect((await list()).waiting).toHaveLength(2);
    await moveTo(37_900);
    expect(await owned()).toBe(0);
    expect((await list()).waiting).toEqual([]);
  });

  it('is refused on the wrong side of the price, and nothing is bought', async () => {
    const res = await buyNow(1, { stopPaise: 40_000, targetPaise: 40_000 });
    expect(Object.keys(res.body.fields)).toEqual(['stopPaise', 'targetPaise']);
    expect(await owned()).toBe(0);
  });
});

it('are deleted when the user starts again', async () => {
  await wait('BUY', 'LIMIT', 1, 39_000);
  await asha.post('/api/account/start-again');
  expect(await list()).toEqual({ waiting: [], finished: [] });
});

it('tells only the owner, over the live connection', async () => {
  const signUp = async (name) => {
    const res = await request(app).post('/api/auth/signup').send({ name, email: `${name}@example.com`, password: 'correct horse' });
    return res.headers['set-cookie'][0].split(';')[0];
  };
  const [ravi, mira] = [await signUp('ravi'), await signUp('mira')];
  const order = { symbol: 'ITC', exchange: 'NSE', side: 'BUY', kind: 'LIMIT', quantity: 1, pricePaise: 50_000 };
  await request(app).post('/api/orders/waiting').set('Cookie', ravi).send(order);

  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const feed = startPriceFeed(server, { everyMs: 50 });
  const open = (cookie) =>
    connect(`http://127.0.0.1:${server.address().port}`, { extraHeaders: { cookie }, reconnection: false });
  const sockets = [open(mira), open(ravi)];
  const heardByMira = [];
  sockets[0].on('orderClosed', (data) => heardByMira.push(data));
  try {
    const data = await new Promise((resolve) => sockets[1].once('orderClosed', resolve));
    expect(data.waiting).toMatchObject({ symbol: 'ITC', status: 'DONE' });
    expect(data.cashPaise).toBe(START - data.waiting.filledPaise);
    await new Promise((resolve) => sockets[0].once('prices', resolve));
    expect(heardByMira).toEqual([]);
  } finally {
    sockets.forEach((socket) => socket.close());
    await feed.stop();
  }
});
