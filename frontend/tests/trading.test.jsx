import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { asha, openApp, pricesOf, watchlists } from './helpers/openApp.jsx';

vi.mock('../src/components/StockChart.jsx', () => ({ StockChart: () => null })); // needs a canvas

const itc = { symbol: 'ITC', name: 'ITC Limited', prices: pricesOf(50_000, 50_000) };
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks: [itc] }],
  'GET /api/watchlist': [200, watchlists()],
  'GET /api/stocks/ITC/history?exchange=NSE': [200, { exchange: 'NSE', stock: itc, points: [] }],
  'GET /api/holdings': [200, { holdings: [{ ...itc, quantity: 4, investedPaise: 160_000 }] }],
};
const order = { id: '9', symbol: 'ITC', exchange: 'NSE', quantity: 3, pricePaise: 50_000, createdAt: '2026-12-29T10:00:00Z' };

const typeQuantity = async (value) => {
  const input = screen.getByLabelText('Number of shares');
  await userEvent.clear(input);
  if (value) await userEvent.type(input, value);
};

it('buys a stock and shows the new balance', async () => {
  openApp('/dashboard', {
    ...base,
    'POST /api/orders': [201, { order: { ...order, side: 'BUY' }, cashPaise: 9_850_000 }],
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Buy ITC' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Buy ITC' }));
  await typeQuantity('3');
  expect(dialog.getByText('₹1,500.00')).toBeTruthy();
  await userEvent.click(dialog.getByRole('button', { name: 'Buy' }));

  expect(await screen.findByText('Bought 3 ITC on NSE for ₹1,500.00.')).toBeTruthy();
  expect(screen.getByText('₹98,500.00')).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
});

it.each(['', '0', '-2', '1.5'])('does not send a quantity of "%s"', async (value) => {
  openApp('/dashboard', base); // no answer for POST, so sending one would fail the test
  await userEvent.click(await screen.findByRole('button', { name: 'Buy ITC' }));
  await typeQuantity(value);
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Buy' }));

  expect(screen.getByRole('alert').textContent).toBe('Enter a whole number, 1 or more');
});

it('keeps the window open when the server refuses the order', async () => {
  openApp('/dashboard', {
    ...base,
    'POST /api/orders': [400, { error: 'You do not have enough cash for this order' }],
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Buy ITC' }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Buy' }));

  expect((await screen.findByRole('alert')).textContent).toMatch(/not have enough cash/);
  expect(screen.getByRole('dialog')).toBeTruthy();
});

it('shows holdings with their profit, and sells', async () => {
  openApp('/portfolio', {
    ...base,
    'POST /api/orders': [201, { order: { ...order, side: 'SELL' }, cashPaise: 10_150_000 }],
  });
  expect(await screen.findByText('4 at ₹400.00 average')).toBeTruthy();
  expect(screen.getAllByText('+₹400.00 (+25.00%)')).toHaveLength(2); // the stock and the total

  await userEvent.click(screen.getByRole('button', { name: 'Sell ITC' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Sell ITC' }));
  expect(dialog.getByText('You own 4')).toBeTruthy();
  await userEvent.click(dialog.getByRole('button', { name: 'Sell' }));
  expect(await screen.findByText('Sold 3 ITC on NSE for ₹1,500.00.')).toBeTruthy();
});

it('lists orders', async () => {
  openApp('/orders', {
    ...base,
    'GET /api/orders': [200, { orders: [{ ...order, side: 'SELL' }], limit: 100 }],
  });
  expect(await screen.findByText('3 × ₹500.00')).toBeTruthy();
  expect(screen.getByText('Sell')).toBeTruthy();
});

it('explains empty pages', async () => {
  openApp('/orders', { ...base, 'GET /api/orders': [200, { orders: [], limit: 100 }] });
  expect(await screen.findByText(/haven’t placed any orders/)).toBeTruthy();
});
