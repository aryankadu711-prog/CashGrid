import { createServer } from 'node:http';
import { io as connect } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { startPriceFeed } from '../src/services/priceFeed.service.js';
import { PriceSnapshot } from '../src/models/priceSnapshot.model.js';
import { Stock } from '../src/models/stock.model.js';
import { fillPriceHistory, movePrices, nextPrice } from '../src/services/price.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();

const NOON = Date.parse('2026-12-29T12:00:10+05:30');
const HOUR = 60 * 60 * 1000;

beforeEach(() =>
  Stock.create({ symbol: 'TCS', name: 'TCS', pricePaise: 300_000, previousClosePaise: 300_000 }),
);

describe('nextPrice', () => {
  it('gives whole paise and stays within 10% of yesterday', () => {
    for (const random of [() => 0, () => 1, Math.random]) {
      let price = 300_000;
      for (let i = 0; i < 5000; i += 1) {
        price = nextPrice(price, 300_000, random);
        expect(Number.isInteger(price)).toBe(true);
        expect(price).toBeGreaterThanOrEqual(270_000);
        expect(price).toBeLessThanOrEqual(330_000);
      }
    }
  });

  it('never reaches zero', () => {
    expect(nextPrice(1, 1, () => 0)).toBe(1);
  });
});

describe('movePrices', () => {
  it('saves the new price and one snapshot a minute', async () => {
    await movePrices(NOON);
    const [moved] = await movePrices(NOON + 3000);
    expect((await Stock.findOne()).pricePaise).toBe(moved.pricePaise);

    await movePrices(NOON + 60_000);
    const snapshots = await PriceSnapshot.find().sort('time');
    expect(snapshots).toHaveLength(2);
    expect(snapshots[0].prices.get('TCS')).toBe(moved.pricePaise);
  });

  it('starts a new day at midnight in India', async () => {
    await movePrices(NOON);
    const { pricePaise: lastPrice } = await Stock.findOne();

    await movePrices(NOON + 11 * HOUR); // 11 pm
    expect((await Stock.findOne()).previousClosePaise).toBe(300_000);

    await Stock.updateOne({}, { pricePaise: lastPrice });
    await movePrices(NOON + 13 * HOUR); // 1 am
    expect((await Stock.findOne()).previousClosePaise).toBe(lastPrice);
  });
});

describe('history', () => {
  it('is filled once, then listed oldest first', async () => {
    await fillPriceHistory(NOON);
    await fillPriceHistory(NOON);
    expect(await PriceSnapshot.countDocuments()).toBe(288);

    const { status, body } = await (await newUser('asha')).get('/api/stocks/tcs/history');
    expect(status).toBe(200);
    expect(body.stock.symbol).toBe('TCS');
    expect(body.points).toHaveLength(288);
    expect(body.points.every((point, i) => i === 0 || point.time > body.points[i - 1].time)).toBe(true);
  });

  it('is filled once when two servers start together', async () => {
    await Promise.all([fillPriceHistory(NOON), fillPriceHistory(NOON)]);
    expect(await PriceSnapshot.countDocuments()).toBe(288);
  });

  it('refuses visitors and unknown stocks', async () => {
    expect((await request(app).get('/api/stocks/TCS/history')).status).toBe(401);
    expect((await (await newUser('asha')).get('/api/stocks/NOPE/history')).status).toBe(404);
  });
});

describe('live feed', () => {
  let server;
  let feed;
  let socket;

  beforeEach(async () => {
    server = createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    feed = startPriceFeed(server, { everyMs: 20 });
  });
  afterEach(async () => {
    socket?.close();
    await feed.stop();
  });

  const open = (cookie) => {
    socket = connect(`http://127.0.0.1:${server.address().port}`, {
      extraHeaders: { cookie },
      reconnection: false,
    });
    return socket;
  };
  const next = (name) => new Promise((resolve) => socket.once(name, resolve));

  it('sends new prices to a logged-in user', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'correct horse' });
    open(res.headers['set-cookie'][0].split(';')[0]);

    expect(await next('prices')).toEqual([
      { symbol: 'TCS', pricePaise: expect.any(Number), previousClosePaise: 300_000 },
    ]);
  });

  it('refuses a visitor, and prices rest while nobody is connected', async () => {
    open('');
    expect((await next('connect_error')).message).toBe('Please log in');

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await PriceSnapshot.countDocuments()).toBe(0);
  });
});
