import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { send, sendPrices } from './helpers/fakeSocket.js';
import { asha, openApp, pricesOf, watchlists } from './helpers/openApp.jsx';

// The chart draws on a canvas, which these tests don't have. The browser check covers it.
vi.mock('../src/components/StockChart.jsx', () => ({
  StockChart: ({ points, kind }) => <p>Chart with {points.length} points as {kind}</p>,
}));

const itc = { symbol: 'ITC', name: 'ITC Limited', prices: pricesOf(50_000, 50_000) };
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks: [itc] }],
  'GET /api/watchlist': [200, watchlists('ITC')],
  'GET /api/stocks/ITC/history?exchange=NSE': [200, { exchange: 'NSE', stock: itc, points: [] }],
  'GET /api/holdings': [200, { holdings: [{ ...itc, quantity: 2, investedPaise: 100_000 }] }],
};
const moved = [{ symbol: 'ITC', prices: pricesOf(55_000, 50_000) }];

it('moves prices on the dashboard and in an open order window', async () => {
  openApp('/dashboard', base);
  await userEvent.click(await screen.findByRole('button', { name: 'Buy ITC' }));
  sendPrices(moved);

  expect(screen.getAllByText('+10.00%')).toHaveLength(2); // the list and the chosen stock
  expect(within(screen.getByRole('dialog')).getByText('₹550.00')).toBeTruthy();
});

it('moves the profit on the portfolio page', async () => {
  openApp('/portfolio', base);
  await screen.findByText('2 at ₹500.00 average');
  sendPrices(moved);
  expect(screen.getAllByText('+₹100.00 (+10.00%)')).toHaveLength(3); // the stock, the total and the change since yesterday
});

it('says when prices are not live', async () => {
  openApp('/dashboard', base);
  expect(await screen.findByText('Connecting to live prices…')).toBeTruthy();
  await waitFor(() => send('connect')); // the page starts to listen a moment after it appears
  expect(screen.getByText('Prices are live')).toBeTruthy();
  send('disconnect');
  expect(screen.getByText('Connecting to live prices…')).toBeTruthy();
});

it('shows a stock with its chart, highest and lowest price', async () => {
  const points = [
    { time: 60, pricePaise: 48_000 },
    { time: 120, pricePaise: 52_000 },
  ];
  openApp('/stocks/ITC', { ...base, 'GET /api/stocks/ITC/history?exchange=NSE': [200, { exchange: 'NSE', stock: itc, points }] });

  expect(await screen.findByText('Chart with 2 points as line')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Candles' }));
  expect(screen.getByText('Chart with 2 points as candles')).toBeTruthy();
  sendPrices(moved);
  expect(screen.getByText('+₹50.00 (+10.00%) since yesterday')).toBeTruthy();
  expect(within(screen.getByText('Highest in 1D').parentElement).getByText('₹550.00')).toBeTruthy();
  expect(within(screen.getByText('Lowest in 1D').parentElement).getByText('₹480.00')).toBeTruthy();
});
