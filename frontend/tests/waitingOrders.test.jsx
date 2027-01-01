import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { describePlan, toPaise } from '../src/lib/waitingOrders.js';
import { send, sendPrices } from './helpers/fakeSocket.js';
import { asha, openApp, pricesOf, watchlists } from './helpers/openApp.jsx';

vi.mock('../src/components/StockChart.jsx', () => ({ StockChart: () => null })); // needs a canvas

const itc = { symbol: 'ITC', name: 'ITC Limited', sector: 'Consumer', prices: pricesOf(50_000, 50_000) };
const waiting = { ...itc, id: 'w1', exchange: 'NSE', side: 'BUY', kind: 'LIMIT', quantity: 3, pricePaise: 49_000, isPair: false, status: 'WAITING' };
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks: [itc] }],
  'GET /api/watchlist': [200, watchlists()],
  'GET /api/stocks/ITC/history?exchange=NSE': [200, { exchange: 'NSE', stock: itc, points: [] }],
  'GET /api/holdings': [200, { holdings: [{ ...itc, quantity: 4, investedPaise: 200_000 }] }],
  'GET /api/orders': [200, { orders: [], limit: 100 }],
  'GET /api/orders/waiting': [200, { waiting: [waiting], finished: [] }],
  'POST /api/orders/waiting': [201, { waiting }],
};
const posted = (fetch) => {
  const [path, { body }] = fetch.mock.calls.find(([, { method }]) => method === 'POST');
  return [path, JSON.parse(body)];
};
const openDialog = async (url, name) => {
  openApp(url, base);
  await userEvent.click(await screen.findByRole('button', { name }));
  return within(screen.getByRole('dialog'));
};

it('reads prices the way people type them', () => {
  expect(['2990', '2,990.5', ' 2990.50 '].map(toPaise)).toEqual([299_000, 299_050, 299_050]);
  expect(['', '0', '-5', '1.234', 'abc', '1e5'].map(toPaise)).toEqual([null, null, null, null, null, null]);
});

it('describes each kind of order', () => {
  expect(describePlan(waiting)).toBe('Buy 3 ITC when the price falls to ₹490.00');
  expect(describePlan({ ...waiting, side: 'SELL' })).toMatch(/Sell 3 ITC when the price rises/);
  expect(describePlan({ ...waiting, side: 'SELL', kind: 'STOP' })).toMatch(/Sell 3 ITC when the price falls/);
});

it('saves a limit order with a stop-loss', async () => {
  const dialog = await openDialog('/dashboard', 'Buy ITC');
  const fetch = vi.spyOn(globalThis, 'fetch');
  await userEvent.click(dialog.getByRole('button', { name: 'Limit' }));
  expect(dialog.getByLabelText('Your price for one share').value).toBe('495.00'); // 1% below ₹500
  await userEvent.click(dialog.getByRole('button', { name: '−2%' }));
  expect(dialog.getByText('You pay at most')).toBeTruthy();
  await userEvent.click(dialog.getByLabelText('Set a stop-loss'));
  expect(dialog.getByLabelText('Sell if the price falls to').value).toBe('465.50'); // 5% below ₹490
  await userEvent.click(dialog.getByRole('button', { name: 'Save order' }));

  expect(await screen.findByText(/Saved: Buy 3 ITC when the price falls to ₹490.00/)).toBeTruthy();
  expect(posted(fetch)).toEqual([
    '/api/orders/waiting',
    { symbol: 'ITC', exchange: 'NSE', side: 'BUY', kind: 'LIMIT', quantity: 1, pricePaise: 49_000, stopPaise: 46_550 },
  ]);
});

it('offers a stop-loss when selling, and refuses a price that is not a number', async () => {
  const dialog = await openDialog('/portfolio', 'Sell ITC');
  expect(dialog.queryByLabelText('Set a target')).toBeNull();
  await userEvent.click(dialog.getByRole('button', { name: 'Stop-loss' }));
  const price = dialog.getByLabelText('Your price for one share');
  expect(price.value).toBe('490.00');
  await userEvent.clear(price);
  await userEvent.type(price, 'abc');
  await userEvent.click(dialog.getByRole('button', { name: 'Save order' }));
  expect(dialog.getByRole('alert').textContent).toMatch(/Enter each price as a number/);
});

it('lists waiting orders with the distance to go, and cancels one', async () => {
  const answers = { ...base, 'DELETE /api/orders/waiting/w1': [204, null] };
  openApp('/orders', answers);
  expect(await screen.findByText(/Now ₹500.00, ₹10.00 to go/)).toBeTruthy();
  await sendPrices([{ symbol: 'ITC', prices: pricesOf(49_500, 50_000) }]);
  expect(screen.getByText(/Now ₹495.00, ₹5.00 to go/)).toBeTruthy();

  answers['GET /api/orders/waiting'] = [200, { waiting: [], finished: [{ ...waiting, status: 'CANCELLED', reason: 'You cancelled it' }] }];
  await userEvent.click(screen.getByRole('button', { name: /^Cancel: Buy 3 ITC/ }));
  expect(await screen.findByText(/Nothing is waiting/)).toBeTruthy();
  expect(screen.getByText(/You cancelled it/)).toBeTruthy();
});

it('shows a message on any page when an order goes through, with the new balance', async () => {
  openApp('/dashboard', base);
  await screen.findByText('₹1,00,000.00');
  await send('orderClosed', { waiting: { ...waiting, status: 'DONE', filledPaise: 48_900 }, cashPaise: 9_853_300 });
  expect(screen.getByText('Bought 3 ITC at ₹489.00')).toBeTruthy();
  expect(screen.getByText('₹98,533.00')).toBeTruthy();

  await send('orderClosed', { waiting: { ...waiting, id: 'w2', status: 'FAILED', reason: 'You only own 2' } });
  expect(screen.getByText('Did not buy 3 ITC. You only own 2.')).toBeTruthy();
  await userEvent.click(screen.getAllByRole('button', { name: 'Close message' })[1]);
  expect(screen.queryByText('Bought 3 ITC at ₹489.00')).toBeNull();
});
