import { createServer } from 'node:http';
import request from 'supertest';
import { io as connect } from 'socket.io-client';
import { beforeEach, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { PriceAlert } from '../src/models/priceAlert.model.js';
import { Stock } from '../src/models/stock.model.js';
import { User } from '../src/models/user.model.js';
import { bsePrice } from '../src/services/exchange.service.js';
import { checkAlerts } from '../src/services/priceAlert.service.js';
import { startPriceFeed } from '../src/services/priceFeed.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();

const makePro = (name) => User.updateOne({ email: `${name}@example.com` }, { proUntil: new Date(Date.now() + 86_400_000) });
async function newPro(name) {
  const agent = await newUser(name);
  await makePro(name);
  return agent;
}

let asha;
beforeEach(async () => {
  await Stock.create({ symbol: 'ITC', name: 'ITC', pricePaise: 40_000, previousClosePaise: 40_000 });
  asha = await newPro('asha');
});

const add = (pricePaise, more) => asha.post('/api/alerts').send({ symbol: 'ITC', exchange: 'NSE', pricePaise, ...more });
const list = async () => (await asha.get('/api/alerts')).body;
async function moveTo(pricePaise) {
  await Stock.updateOne({ symbol: 'ITC' }, { pricePaise });
  return checkAlerts(await Stock.find().lean());
}

it('goes off once when the price rises or falls to the chosen one', async () => {
  expect((await add(41_000)).body.alert.direction).toBe('RISE');
  expect((await add(39_000)).body.alert.direction).toBe('FALL');
  expect(await moveTo(40_999)).toEqual([]);
  expect(await moveTo(39_001)).toEqual([]);

  const [risen, ...others] = await moveTo(41_200);
  expect(others).toEqual([]);
  expect(risen).toMatchObject({ direction: 'RISE', reachedPaise: 41_200 });
  expect(await moveTo(41_300)).toEqual([]);
  expect(await moveTo(39_000)).toHaveLength(1);
  expect(await list()).toMatchObject({ watching: [], reached: [{ direction: 'FALL', seen: false }, { direction: 'RISE' }] });
});

it('watches the price of the chosen exchange', async () => {
  const pricePaise = bsePrice(41_000);
  await add(pricePaise, { exchange: 'BSE' });
  expect(await moveTo(40_500)).toEqual([]);
  expect(await moveTo(41_000)).toHaveLength(1);
});

it('remembers which ones the user has seen', async () => {
  await add(41_000);
  await moveTo(41_000);
  expect((await asha.post('/api/alerts/seen')).status).toBe(204);
  expect((await list()).reached[0].seen).toBe(true);
});

it('refuses a wrong form', async () => {
  const wrong = [[40_000], [0], [1.5], ['a'], [41_000, { exchange: 'NYSE' }]];
  for (const args of wrong) expect((await add(...args)).status).toBe(400);
  expect((await add(41_000, { symbol: 'NOPE' })).status).toBe(404);
  expect((await request(app).get('/api/alerts')).status).toBe(401);
});

it('needs Pro for a new alert, and keeps the old ones', async () => {
  await add(41_000);
  await User.updateOne({}, { proUntil: null });
  expect((await add(42_000)).status).toBe(403);
  expect((await list()).watching).toHaveLength(1);
  expect(await moveTo(41_000)).toHaveLength(1);
});

it('allows 50 alerts at a time', async () => {
  const [user, stock] = [await User.findOne(), await Stock.findOne()];
  const alert = { user: user._id, stock: stock._id, exchange: 'NSE', direction: 'RISE', pricePaise: 50_000 };
  await PriceAlert.insertMany(Array(50).fill(alert));
  expect((await add(41_000)).body.error).toMatch(/50 alerts/);
});

it('can be deleted by its owner only', async () => {
  const { id } = (await add(41_000)).body.alert;
  const ravi = await newUser('ravi');
  expect((await ravi.get('/api/alerts')).body.watching).toEqual([]);
  expect((await ravi.delete(`/api/alerts/${id}`)).status).toBe(404);
  expect((await asha.delete(`/api/alerts/${id}`)).status).toBe(204);
  expect((await asha.delete('/api/alerts/wrong')).status).toBe(404);
  expect((await list()).watching).toEqual([]);
});

it('tells only the owner, over the live connection', async () => {
  const signUp = async (name) => {
    const res = await request(app).post('/api/auth/signup').send({ name, email: `${name}@example.com`, password: 'correct horse' });
    return res.headers['set-cookie'][0].split(';')[0];
  };
  const [ravi, mira] = [await signUp('ravi'), await signUp('mira')];
  await makePro('ravi');
  await request(app).post('/api/alerts').set('Cookie', ravi).send({ symbol: 'ITC', exchange: 'NSE', pricePaise: 41_000 });
  await PriceAlert.updateOne({}, { pricePaise: 1 }); // any price is above this

  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const feed = startPriceFeed(server, { everyMs: 50 });
  const sockets = [mira, ravi].map((cookie) =>
    connect(`http://127.0.0.1:${server.address().port}`, { extraHeaders: { cookie }, reconnection: false }),
  );
  const heardByMira = [];
  sockets[0].on('alertReached', (data) => heardByMira.push(data));
  try {
    const { alert } = await new Promise((resolve) => sockets[1].once('alertReached', resolve));
    expect(alert).toMatchObject({ symbol: 'ITC', seen: false });
    await new Promise((resolve) => sockets[0].once('prices', resolve));
    expect(heardByMira).toEqual([]);
  } finally {
    sockets.forEach((socket) => socket.close());
    await feed.stop();
  }
});
