import readExcelFile from 'read-excel-file/node';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Order } from '../src/models/order.model.js';
import { Stock } from '../src/models/stock.model.js';
import { User } from '../src/models/user.model.js';
import { makeBadges } from '../src/services/account.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();

const START = 1_00_00_000; // ₹1,00,000 in paise
const PASSWORD = 'correct horse'; // the one newUser signs up with

beforeEach(() =>
  Stock.create([
    { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', pricePaise: 300_000, previousClosePaise: 1 },
    { symbol: 'LT', name: 'Larsen, Toubro', sector: 'Infrastructure', pricePaise: 40_000, previousClosePaise: 1 },
  ]),
);

const trade = (agent, side, symbol, quantity, exchange = 'NSE') =>
  agent.post('/api/orders').send({ side, symbol, quantity, exchange });
const me = async (agent) => (await agent.get('/api/auth/me')).body.user;
const badges = async (agent) =>
  Object.fromEntries((await agent.get('/api/account')).body.badges.map(({ name, count }) => [name, count]));

it.each([
  ['get', '/api/account'],
  ['patch', '/api/account'],
  ['post', '/api/account/password'],
  ['post', '/api/account/start-again'],
  ['get', '/api/account/tradebook'],
])('refuses a visitor: %s %s', async (method, url) => {
  expect((await request(app)[method](url)).status).toBe(401);
});

describe('the account', () => {
  it('counts progress towards each badge', async () => {
    const asha = await newUser('asha');
    await trade(asha, 'BUY', 'TCS', 2);
    await trade(asha, 'BUY', 'LT', 1, 'BSE');
    await Stock.updateOne({ symbol: 'TCS' }, { pricePaise: 310_000 });
    await trade(asha, 'SELL', 'TCS', 1);

    expect(await badges(asha)).toEqual({
      'First step': 3,
      'First win': 1,
      'Two markets': 2,
      'Well spread': 2,
      'Sharp eye': 1,
      Regular: 3,
    });
    const { body } = await asha.get('/api/account');
    expect(body.memberId).toMatch(/^CG[0-9A-F]{6}$/);
    expect(JSON.stringify(body)).not.toContain('passwordHash');
  });

  it('starts with no badges', () => {
    expect(makeBadges({ orders: [], sales: [], sectors: 0 }).every(({ count }) => count === 0)).toBe(true);
  });

  it('changes only the name', async () => {
    const asha = await newUser('asha');
    const res = await asha.patch('/api/account').send({ name: '  Asha Rao ', cashPaise: 5 });
    expect(res.body.user).toMatchObject({ name: 'Asha Rao', cashPaise: START });
    expect((await me(asha)).name).toBe('Asha Rao');
    expect((await asha.patch('/api/account').send({ name: ' ' })).body.fields.name).toBe('Enter your name');
  });
});

describe('changing the password', () => {
  const change = (agent, currentPassword, newPassword) =>
    agent.post('/api/account/password').send({ currentPassword, newPassword });
  const logIn = (password, agent = request(app)) =>
    agent.post('/api/auth/login').send({ email: 'asha@example.com', password });

  it('needs the current password and a good new one', async () => {
    const asha = await newUser('asha');
    const wrong = await change(asha, 'not this one', 'battery staple');
    expect(wrong.status).toBe(400);
    expect(wrong.body.fields).toEqual({ currentPassword: 'This is not your current password' });
    expect((await change(asha, PASSWORD, 'short')).body.fields).toEqual({ newPassword: 'Use at least 8 characters' });
    expect((await logIn(PASSWORD)).status).toBe(200);
  });

  it('replaces the old password and keeps this browser logged in', async () => {
    const asha = await newUser('asha');
    expect((await change(asha, PASSWORD, 'battery staple')).status).toBe(204);
    expect((await me(asha)).name).toBe('asha');
    expect((await logIn(PASSWORD)).status).toBe(401);
    expect((await logIn('battery staple')).status).toBe(200);
  });

  it('ends logins from before the change', async () => {
    const asha = await newUser('asha');
    expect((await asha.get('/api/auth/me')).status).toBe(200);
    await User.updateOne({}, { passwordChangedAt: new Date(Date.now() + 2000) }); // as if it changed later
    expect((await asha.get('/api/auth/me')).status).toBe(401);
  });
});

it('starts again for one user only', async () => {
  const [asha, ravi] = [await newUser('asha'), await newUser('ravi')];
  await trade(asha, 'BUY', 'TCS', 2);
  await trade(ravi, 'BUY', 'TCS', 1);

  const res = await asha.post('/api/account/start-again');
  expect(res.body.user).toMatchObject({ name: 'asha', cashPaise: START });
  expect((await asha.get('/api/holdings')).body.holdings).toEqual([]);
  expect((await asha.get('/api/orders')).body.orders).toEqual([]);

  expect((await ravi.get('/api/holdings')).body.holdings).toHaveLength(1);
  expect((await me(ravi)).cashPaise).toBe(START - 300_000);
});

it('downloads every order with the profit of each sale', async () => {
  const [asha, ravi] = [await newUser('asha'), await newUser('ravi')];
  await trade(ravi, 'BUY', 'TCS', 1);
  await trade(asha, 'BUY', 'LT', 2);
  await Stock.updateOne({ symbol: 'LT' }, { pricePaise: 45_050 });
  await trade(asha, 'SELL', 'LT', 1);
  await Order.collection.updateMany({}, { $set: { createdAt: new Date('2026-12-31T20:00:00Z') } });

  const res = await asha
    .get('/api/account/tradebook')
    .buffer()
    .parse((answer, done) => {
      const parts = [];
      answer.on('data', (part) => parts.push(part)).on('end', () => done(null, Buffer.concat(parts)));
    });
  expect(res.headers['content-type']).toMatch(/spreadsheetml/);
  expect(res.headers['content-disposition']).toBe('attachment; filename=CashGrid-trades.xlsx');

  const [summary, stocks, trades] = await readExcelFile(res.body);
  const result = Object.fromEntries(summary.data.map(([name, value]) => [name, value]));
  expect(result).toMatchObject({
    'Cash you started with': 100_000,
    'Total value now': 100_101,
    'Overall profit or loss': 101,
    Orders: 2,
    Buys: 1,
    Sells: 1,
    'Profit or loss from sales': 50.5,
    'Profit or loss on stocks you own': 50.5,
  });
  expect(stocks.data[1]).toEqual(['LT', 'Larsen, Toubro', 'Infrastructure', 2, 1, 1, 50.5, 450.5, 50.5]);
  expect(trades.data).toHaveLength(3);
  expect(trades.data[2][0].toISOString()).toMatch(/^2027-01-01T01:30/);
  expect(trades.data[2].slice(2)).toEqual(['LT', 'Larsen, Toubro', 'NSE', 'SELL', 1, 450.5, 450.5, 50.5]);
});
