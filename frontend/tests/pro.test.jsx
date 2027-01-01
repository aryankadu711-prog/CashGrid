import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { priceBands, relativeStrength } from '../src/lib/analysis.js';
import { checkCard, formatCard, formatExpiry, testCards } from '../src/lib/practiceCard.js';
import { asha, freePlan, openApp } from './helpers/openApp.jsx';

vi.mock('../src/components/StockChart.jsx', () => ({ StockChart: () => null })); // needs a canvas

const member = { 'GET /api/auth/me': [200, { user: { ...asha, isPro: false } }] };
const paid = {
  ...freePlan,
  isPro: true,
  canTry: false,
  proUntil: '2027-02-02T00:00:00Z',
  subscription: { cycle: 'MONTHLY', pricePaise: 19_900, status: 'active', paidUntil: '2027-02-01T12:00:00Z', willCancel: false },
};
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));
const sent = (path) => JSON.parse(fetch.mock.calls.find(([url]) => url === path)[1].body);

// A pretend Razorpay window. finish says what the user does in it.
let options;
let finish;
beforeEach(() => {
  finish = () => options.handler({ razorpay_payment_id: 'pay_1', razorpay_subscription_id: 'sub_1', razorpay_signature: 'abc' });
  window.Razorpay = class {
    constructor(given) {
      options = given;
    }
    open() {
      finish();
    }
  };
  // The script of Razorpay does not load in a test, so say right away that it did.
  vi.spyOn(document.head, 'append').mockImplementation((script) => script.onload());
});
afterEach(() => vi.restoreAllMocks());

const order = { keyId: 'rzp_test_1', subscriptionId: 'sub_1', payUrl: 'https://rzp.io/i/x' };

it('pays for a monthly plan in the window of Razorpay', async () => {
  let plan = freePlan;
  openApp('/pro', {
    ...member,
    'GET /api/pro': () => [200, plan],
    'POST /api/pro/subscribe': [201, order],
    'POST /api/pro/confirm': () => { plan = paid; return [200, paid]; },
  });
  await userEvent.click(await screen.findByRole('radio', { name: /Monthly/ }));
  vi.stubGlobal('fetch', vi.fn(fetch));
  await click('Subscribe for ₹199 a month');

  expect(await screen.findByText('Payment received. Welcome to CashGrid Pro!')).toBeTruthy();
  expect(await screen.findByText('Renews on 1 February 2027.')).toBeTruthy();
  expect(sent('/api/pro/subscribe')).toEqual({ cycle: 'MONTHLY' });
  expect(sent('/api/pro/confirm')).toEqual({ paymentId: 'pay_1', subscriptionId: 'sub_1', signature: 'abc' });
  expect(options).toMatchObject({ key: 'rzp_test_1', subscription_id: 'sub_1' });
});

it('changes nothing when the user closes the window', async () => {
  finish = () => options.modal.ondismiss();
  openApp('/pro', { ...member, 'POST /api/pro/subscribe': [201, order] });
  await click('Subscribe for ₹1,999 a year');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Subscribe for ₹1,999 a year' }).disabled).toBe(false));
  expect(screen.queryByRole('alert')).toBeNull();
});

it('pays with the dummy card, and refuses every other card', async () => {
  let plan = { ...freePlan, payWith: 'PRACTICE' };
  const practice = { ...paid.subscription, isPractice: true, method: 'CARD', payments: [{ paidAt: '2027-01-01T12:00:00Z', amountPaise: 19_900 }] };
  openApp('/pro', {
    ...member,
    'GET /api/pro': () => [200, plan],
    'POST /api/pro/practice': () => { plan = { ...paid, subscription: practice }; return [200, plan]; },
  });
  await userEvent.click(await screen.findByRole('radio', { name: /Monthly/ }));
  await userEvent.click(screen.getByRole('link', { name: 'Subscribe for ₹199 a month' }));
  vi.stubGlobal('fetch', vi.fn(fetch));

  await userEvent.type(screen.getByLabelText('Card number'), '5500005555555559');
  await click('Pay ₹199 with pretend money');
  expect(screen.getByText(/never type a real card/)).toBeTruthy();
  expect(screen.getByText('Type any 3 digits')).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();

  await click('Fill in the test card for me');
  await click('Pay ₹199 with pretend money');
  expect(await screen.findByText('Practice payment done. Welcome to CashGrid Pro!')).toBeTruthy();
  expect(await screen.findByText('1 January 2027')).toBeTruthy();
  expect(sent('/api/pro/practice')).toEqual({ cycle: 'MONTHLY', method: 'CARD' }); // and no card number
});

it('pays with the pretend UPI code', async () => {
  openApp('/pro/checkout?cycle=YEARLY', { ...member, 'POST /api/pro/practice': [200, paid] });
  await click('UPI QR');
  expect(await screen.findByTitle('Practice QR code')).toBeTruthy();
  vi.stubGlobal('fetch', vi.fn(fetch));
  await click('Pretend that I scanned and paid');
  expect(await screen.findByText('Practice payment done. Welcome to CashGrid Pro!')).toBeTruthy();
  expect(sent('/api/pro/practice')).toEqual({ cycle: 'YEARLY', method: 'UPI' });
});

it('checks the date of a card', () => {
  const now = new Date(2027, 0, 31);
  const errors = (expiry) => checkCard({ number: testCards.good, expiry, cvv: '123' }, now);
  expect(errors('01 / 27')).toEqual({});
  expect(errors('12 / 26')).toHaveProperty('expiry');
  expect(errors('13 / 30')).toHaveProperty('expiry');
  expect(checkCard({ number: testCards.declined, expiry: '01 / 30', cvv: '123' }, now).number).toContain('declined');
  expect(formatCard('41111111-11111111999')).toBe(testCards.good);
  expect(formatExpiry('1230')).toBe('12 / 30');
});

it('starts the free week', async () => {
  let plan = { ...freePlan, payWith: 'PRACTICE' };
  openApp('/pro', {
    ...member,
    'GET /api/pro': () => [200, plan],
    'POST /api/pro/trial': () => { plan = { ...plan, isPro: true, canTry: false, proUntil: '2027-01-08T12:00:00Z' }; return [200, plan]; },
  });
  await click('Try Pro free for 7 days');
  expect(await screen.findByText('Your free week of Pro ends on 8 January 2027.')).toBeTruthy();
});

it('cancels a plan after asking', async () => {
  let plan = paid;
  openApp('/pro', {
    'GET /api/auth/me': [200, { user: { ...asha, isPro: true } }],
    'GET /api/pro': () => [200, plan],
    'POST /api/pro/cancel': () => { plan = { ...paid, subscription: { ...paid.subscription, willCancel: true } }; return [200, plan]; },
  });
  await click('Cancel plan…');
  await userEvent.click(within(screen.getByRole('dialog', { name: 'Cancel CashGrid Pro?' })).getByRole('button', { name: 'Cancel plan' }));
  expect(await screen.findByText('Cancelled. Pro stays on until 1 February 2027.')).toBeTruthy();
});

it('shows the report to Pro members only', async () => {
  const analytics = {
    startPaise: 100, values: [{ day: '2026-12-31', valuePaise: 100 }], sales: [], salesProfitPaise: 0, buys: 1,
    mostTraded: { symbol: 'ITC', name: 'ITC', orders: 1 },
  };
  openApp('/analytics', { ...member, 'GET /api/analytics': [200, analytics] });
  expect((await screen.findByRole('link', { name: 'See CashGrid Pro' })).getAttribute('href')).toBe('/pro');
});

it('shows the numbers of the report', async () => {
  const analytics = {
    startPaise: 100, values: [{ day: '2026-12-31', valuePaise: 100 }], sales: [], salesProfitPaise: 0, buys: 1,
    mostTraded: { symbol: 'ITC', name: 'ITC', orders: 1 },
  };
  const report = {
    biggestFall: { share: 0.25, from: '2026-12-02', to: '2026-12-03' }, averageWinPaise: 20_000, averageLossPaise: -5_000,
    largest: { symbol: 'TCS', share: 0.5 }, cashShare: 0.4, sectors: 1,
    months: [{ name: '2026-12', sales: 2, profitPaise: 15_000 }], stocks: [{ name: 'TCS', sales: 2, profitPaise: 15_000 }],
  };
  openApp('/analytics', { 'GET /api/auth/me': [200, { user: { ...asha, isPro: true } }], 'GET /api/analytics': [200, analytics], 'GET /api/pro/report': [200, report] });
  expect(await screen.findByText('25.00%')).toBeTruthy();
  expect(screen.getByText('December 2026')).toBeTruthy();
  expect(screen.getByText('Your average win is 4.0 times as large as your average loss.')).toBeTruthy();
  expect(screen.getByText(/if it falls by 10%, you lose about 5.00%/)).toBeTruthy();
});

it('works out price bands and RSI', () => {
  const candles = (...closes) => closes.map((close, i) => ({ time: i, close }));
  const [band] = priceBands(candles(2, 4, 4, 4, 5, 5, 7, 9), 8); // a well-known example: average 5, deviation 2
  expect(band).toEqual({ time: 7, upper: 9, middle: 5, lower: 1 });
  expect(relativeStrength(candles(1, 2, 3, 4), 3)).toEqual([{ time: 3, value: 100 }]);
  expect(relativeStrength(candles(4, 3, 2, 1), 3)).toEqual([{ time: 3, value: 0 }]);
  // Gains 2 and 0, losses 0 and 1: averages 1 and 0.5, so two thirds. Then a gain of 1: averages 1 and 0.25.
  const values = relativeStrength(candles(1, 3, 2, 3), 2).map(({ value }) => value);
  expect(values[0]).toBeCloseTo(66.67, 2);
  expect(values[1]).toBeCloseTo(80, 2);
});
