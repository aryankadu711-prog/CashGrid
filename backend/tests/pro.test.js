import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';
import { Subscription } from '../src/models/subscription.model.js';
import { User } from '../src/models/user.model.js';
import { findBiggestFall, makeReport } from '../src/services/proReport.service.js';
import { addMissingStocks } from '../src/services/stock.service.js';
import { newUser, useDatabase } from './helpers/db.js';

useDatabase();

const SECRET = 'a-test-secret';
const LAKH = 1_00_000_00;
const DAY = 24 * 60 * 60 * 1000;
let asha;
let remote; // what the pretend Razorpay knows about the newest subscription
let calls;

// A pretend Razorpay, because tests must not depend on another company's server.
function fakeRazorpay(url, { method, body, headers }) {
  const path = url.replace('https://api.razorpay.com/v1', '');
  const sent = body && JSON.parse(body);
  calls.push({ path, method, sent, headers });
  if (path === '/plans') return { id: `plan_${sent.period}` };
  if (path === '/subscriptions') {
    remote = { id: `sub_${calls.length}`, status: 'created', short_url: 'https://rzp.io/i/x' };
  }
  if (path.endsWith('/cancel') && !sent.cancel_at_cycle_end) remote.status = 'cancelled';
  return remote;
}

beforeEach(async () => {
  calls = [];
  env.razorpayKeyId = 'rzp_test_1';
  env.razorpayKeySecret = SECRET;
  vi.stubGlobal('fetch', async (url, options) => Response.json(fakeRazorpay(url, options)));
  asha = await newUser('asha');
});
afterEach(() => {
  vi.unstubAllGlobals();
  env.razorpayKeyId = undefined;
  env.razorpayKeySecret = undefined;
});

const inDays = (count) => Math.floor((Date.now() + count * DAY) / 1000);
const sign = (subscriptionId, paymentId = 'pay_1', secret = SECRET) =>
  createHmac('sha256', secret).update(`${paymentId}|${subscriptionId}`).digest('hex');
const isPro = async (agent = asha) => (await agent.get('/api/auth/me')).body.user.isPro;
const subscribe = (cycle = 'MONTHLY') => asha.post('/api/pro/subscribe').send({ cycle });
const confirm = (subscriptionId, signature = sign(subscriptionId), agent = asha) =>
  agent.post('/api/pro/confirm').send({ paymentId: 'pay_1', subscriptionId, signature });
// Our copy is checked every ten seconds at most, so make it old.
const forgetCheck = () => Subscription.updateMany({}, { checkedAt: new Date(0) });

async function payFor(cycle) {
  const { subscriptionId } = (await subscribe(cycle)).body;
  remote = { ...remote, status: 'active', current_end: inDays(30) };
  return (await confirm(subscriptionId)).body;
}

describe('the free week', () => {
  it('turns Pro on for seven days, once', async () => {
    expect(await isPro()).toBe(false);
    const [first, second] = await Promise.all([asha.post('/api/pro/trial'), asha.post('/api/pro/trial')]);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(await isPro()).toBe(true);
    const { proUntil, canTry } = (await asha.get('/api/pro')).body;
    expect(Date.parse(proUntil) - Date.now()).toBeGreaterThan(6.9 * DAY);
    expect(canTry).toBe(false);

    await User.updateOne({}, { proUntil: new Date(Date.now() - 1000) });
    expect(await isPro()).toBe(false);
    expect((await asha.post('/api/pro/trial')).status).toBe(409);
  });
});

describe('paying', () => {
  it('opens a payment with the right price, and keeps the secret on the server', async () => {
    const res = await subscribe('YEARLY');
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ keyId: 'rzp_test_1', subscriptionId: remote.id, payUrl: 'https://rzp.io/i/x' });
    expect(JSON.stringify(res.body)).not.toContain(SECRET);
    expect(calls[0].sent).toMatchObject({ period: 'yearly', item: { amount: 199900, currency: 'INR' } });
    expect(calls[1].sent).toMatchObject({ plan_id: 'plan_yearly', total_count: 10 });
    expect(await isPro()).toBe(false);
  });

  it('makes each plan once, and uses an unpaid subscription again', async () => {
    const first = (await subscribe()).body.subscriptionId;
    expect((await subscribe()).body.subscriptionId).toBe(first);
    expect(calls.filter(({ path }) => path === '/plans')).toHaveLength(1);
    expect(calls.filter(({ path }) => path === '/subscriptions')).toHaveLength(1);
  });

  it('turns Pro on after a real payment', async () => {
    const pro = await payFor('MONTHLY');
    expect(pro).toMatchObject({ isPro: true, subscription: { cycle: 'MONTHLY', status: 'active', willCancel: false } });
    expect(await isPro()).toBe(true);
    expect((await subscribe('YEARLY')).status).toBe(409);
  });

  it('refuses a made-up payment, and somebody else’s', async () => {
    const { subscriptionId } = (await subscribe()).body;
    expect((await confirm(subscriptionId, sign(subscriptionId, 'pay_1', 'wrong'))).status).toBe(400);
    expect((await confirm(subscriptionId, sign(subscriptionId, 'pay_2'))).status).toBe(400);
    expect((await confirm(subscriptionId, 'zz')).status).toBe(400);
    const ravi = await newUser('ravi');
    expect((await confirm(subscriptionId, sign(subscriptionId), ravi)).status).toBe(400);
    expect(await isPro()).toBe(false);
    expect(await isPro(ravi)).toBe(false);
  });

  it('does not keep the user waiting when Razorpay is still busy', async () => {
    const { subscriptionId } = (await subscribe()).body;
    expect((await confirm(subscriptionId)).body).toMatchObject({ isPro: true, subscription: { status: 'authenticated' } });
  });

  it('notices a payment on Razorpay’s own page', async () => {
    await subscribe();
    remote = { ...remote, status: 'active', current_end: inDays(30) };
    expect((await asha.get('/api/pro')).body.isPro).toBe(true);
  });

  it('renews by itself, and ends when the next payment fails', async () => {
    await payFor('MONTHLY');
    await User.updateOne({}, { proUntil: new Date(Date.now() - 1000) });
    await forgetCheck();
    remote.current_end = inDays(60);
    expect(await isPro()).toBe(true);

    await User.updateOne({}, { proUntil: new Date(Date.now() - 1000) });
    await forgetCheck();
    remote.status = 'halted';
    expect(await isPro()).toBe(false);
  });

  it('cancels the next payments and keeps the paid time', async () => {
    await payFor('MONTHLY');
    const res = await asha.post('/api/pro/cancel');
    expect(res.body).toMatchObject({ isPro: true, subscription: { willCancel: true } });
    expect(calls.at(-1)).toMatchObject({ path: expect.stringMatching(/cancel$/), sent: { cancel_at_cycle_end: true } });
    expect((await asha.post('/api/pro/cancel')).status).toBe(409);
    expect((await subscribe('YEARLY')).status).toBe(201); // may choose another plan now
  });

  it('works without keys and when Razorpay is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', () => Promise.reject(new Error('no network')));
    const res = await subscribe();
    expect(res.status).toBe(424);
    expect(res.body.error).toContain('did not answer');

    env.razorpayKeySecret = undefined;
    expect((await asha.get('/api/pro')).body).toMatchObject({ payWith: 'PRACTICE', canTry: true });
    expect((await subscribe()).status).toBe(409);
  });
});

describe('practice payments', () => {
  const pay = (body = { cycle: 'MONTHLY', method: 'CARD' }) => asha.post('/api/pro/practice').send(body);
  beforeEach(() => {
    env.razorpayKeyId = undefined;
    env.razorpayKeySecret = undefined;
  });

  it('turns Pro on, without keeping a card number', async () => {
    const res = await pay({ cycle: 'YEARLY', method: 'UPI', number: '4111111111111111' });
    expect(res.body).toMatchObject({
      isPro: true,
      subscription: { isPractice: true, method: 'UPI', payments: [{ amountPaise: 199900 }] },
    });
    expect(JSON.stringify(await Subscription.find().lean())).not.toContain('4111');
    expect(calls).toHaveLength(0);
    expect((await pay()).status).toBe(409);
    expect((await pay({ cycle: 'MONTHLY', method: 'CASH' })).status).toBe(400);
  });

  it('takes the next payments by itself', async () => {
    await pay();
    const start = new Date('2026-08-31T10:00:00Z');
    await Subscription.updateOne({}, { createdAt: start, paidUntil: new Date('2026-09-30T10:00:00Z') }, { timestamps: false, overwriteImmutable: true });
    await User.updateOne({}, { proUntil: new Date('2026-09-30T10:00:00Z') });
    expect(await isPro()).toBe(true);
    const { subscription } = (await asha.get('/api/pro')).body;
    expect(subscription.payments.slice(-3).map(({ paidAt }) => paidAt.slice(0, 10))).toEqual(['2026-10-31', '2026-09-30', expect.any(String)]);
    expect(Date.parse(subscription.paidUntil)).toBeGreaterThan(Date.now());
  });

  it('shows a renewal at once, also for two clicks at the same moment', async () => {
    const before = (await pay()).body.subscription.paidUntil;
    await Promise.all([asha.post('/api/pro/practice/renew'), asha.post('/api/pro/practice/renew')]);
    const { subscription } = (await asha.get('/api/pro')).body;
    expect(Date.parse(subscription.paidUntil)).toBeGreaterThan(Date.parse(before));
    const months = Math.round((Date.parse(subscription.paidUntil) - Date.now()) / (30.4 * DAY));
    expect(months).toBe(subscription.payments.length);
  });

  it('stops after cancelling, when the paid time is over', async () => {
    await pay();
    expect((await asha.post('/api/pro/cancel')).body).toMatchObject({ isPro: true, subscription: { willCancel: true } });
    expect((await asha.post('/api/pro/practice/renew')).status).toBe(409);
    await Subscription.updateOne({}, { paidUntil: new Date(Date.now() - 1000) });
    await User.updateOne({}, { proUntil: new Date(Date.now() - 1000) });
    expect(await isPro()).toBe(false);
    expect((await asha.get('/api/pro')).body.subscription).toBeNull();
  });

  it('is off while Razorpay is on', async () => {
    env.razorpayKeyId = 'rzp_test_1';
    env.razorpayKeySecret = SECRET;
    expect((await pay()).status).toBe(409);
  });
});

describe('what only Pro can do', () => {
  it('starts again with more cash', async () => {
    const again = (cashPaise) => asha.post('/api/account/start-again').send({ cashPaise });
    expect((await again(50 * LAKH)).status).toBe(403);
    expect((await again(7 * LAKH)).status).toBe(400);
    await asha.post('/api/pro/trial');
    expect((await again(50 * LAKH)).body.user).toMatchObject({ cashPaise: 50 * LAKH, isPro: true });
  });

  it('shows the report', async () => {
    await addMissingStocks();
    await asha.post('/api/orders').send({ symbol: 'ITC', exchange: 'NSE', side: 'BUY', quantity: 10 });
    await asha.post('/api/orders').send({ symbol: 'ITC', exchange: 'NSE', side: 'SELL', quantity: 4 });
    expect((await asha.get('/api/pro/report')).status).toBe(403);
    await asha.post('/api/pro/trial');
    const { body } = await asha.get('/api/pro/report');
    expect(body).toMatchObject({ sectors: 1, largest: { symbol: 'ITC' }, stocks: [{ name: 'ITC', sales: 1, profitPaise: 0 }] });
  });

  it('needs a login', async () => {
    const { default: request } = await import('supertest');
    const { app } = await import('../src/app.js');
    for (const [method, path] of [['get', ''], ['get', '/report'], ['post', '/trial'], ['post', '/subscribe'], ['post', '/confirm'], ['post', '/cancel']]) {
      expect((await request(app)[method](`/api/pro${path}`)).status).toBe(401);
    }
  });
});

describe('the report', () => {
  const values = [100, 120, 90, 110, 130, 125].map((valuePaise, i) => ({ day: `2026-12-0${i + 1}`, valuePaise }));

  it('finds the biggest fall', () => {
    expect(findBiggestFall(values)).toEqual({ share: 0.25, from: '2026-12-02', to: '2026-12-03' });
    expect(findBiggestFall(values.slice(0, 2)).share).toBe(0);
  });

  it('works out averages, months and shares', () => {
    const sale = (symbol, soldAt, profitPaise) => ({ symbol, soldAt: new Date(soldAt), profitPaise });
    const sales = [
      sale('TCS', '2026-11-30T20:00:00Z', 300), // already December in India
      sale('TCS', '2026-12-05T10:00:00Z', 100),
      sale('ITC', '2026-11-05T10:00:00Z', -50),
    ];
    const holdings = [{ quantity: 2, stock: { symbol: 'TCS', sector: 'IT', pricePaise: 25 } }];
    expect(makeReport({ values, sales }, holdings)).toMatchObject({
      averageWinPaise: 200,
      averageLossPaise: -50,
      largest: { symbol: 'TCS', share: 0.4 },
      cashShare: 0.6,
      months: [{ name: '2026-12', sales: 2, profitPaise: 400 }, { name: '2026-11', sales: 1, profitPaise: -50 }],
      stocks: [{ name: 'TCS', profitPaise: 400 }, { name: 'ITC', profitPaise: -50 }],
    });
  });
});
