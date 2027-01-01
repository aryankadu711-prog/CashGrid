import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { asha, openApp, pricesOf, watchlists } from './helpers/openApp.jsx';
import { sendPrices } from './helpers/fakeSocket.js';

vi.mock('../src/components/StockChart.jsx', () => ({
  StockChart: ({ points }) => <p>Chart ends at {points.at(-1).pricePaise}</p>,
}));

const itc = { symbol: 'ITC', name: 'ITC Limited', prices: pricesOf(50_000, 50_000) };
const history = (exchange, pricePaise) => [200, { exchange, stock: itc, points: [{ time: 60, pricePaise }] }];
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks: [itc] }],
  'GET /api/watchlist': [200, watchlists('ITC')],
  'GET /api/holdings': [200, { holdings: [{ ...itc, quantity: 4, investedPaise: 200_000 }] }],
  'GET /api/stocks/ITC/history?exchange=NSE': history('NSE', 50_000),
  'GET /api/stocks/ITC/history?exchange=BSE': history('BSE', 50_100),
};
const pick = (name) => userEvent.click(screen.getByRole('button', { name }));

it('switches the dashboard to BSE prices, live ones too', async () => {
  openApp('/dashboard', base);
  expect(await screen.findByText('Chart ends at 50000')).toBeTruthy();
  await pick('BSE');

  expect(await screen.findByText('Chart ends at 50100')).toBeTruthy();
  expect(screen.getByText('Bombay Stock Exchange, with simulated prices')).toBeTruthy();
  expect(screen.getAllByText('₹501.00')).toHaveLength(2); // the list and the chosen stock

  await sendPrices([{ symbol: 'ITC', prices: pricesOf(60_000, 50_000) }]);
  expect(screen.getAllByText('₹601.00')).toHaveLength(2);
});

it('switches a stock page, and remembers BSE from the address', async () => {
  openApp('/stocks/ITC?exchange=BSE', base);
  expect(await screen.findByText('Chart ends at 50100')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'All stocks' }).getAttribute('href')).toBe('/dashboard?exchange=BSE');

  await pick('NSE');
  expect(await screen.findByText('Chart ends at 50000')).toBeTruthy();
});

it('sells on the exchange chosen in the order window', async () => {
  openApp('/portfolio', {
    ...base,
    'POST /api/orders': [
      201,
      { order: { id: '1', symbol: 'ITC', exchange: 'BSE', side: 'SELL', quantity: 1, pricePaise: 50_100 }, cashPaise: 1 },
    ],
  });
  const send = vi.spyOn(globalThis, 'fetch');
  await userEvent.click(await screen.findByRole('button', { name: 'Sell ITC' }));
  const dialog = within(screen.getByRole('dialog'));
  await userEvent.click(dialog.getByRole('button', { name: 'BSE' }));
  expect(dialog.getByText('₹501.00')).toBeTruthy();
  await userEvent.click(dialog.getByRole('button', { name: 'Sell' }));

  expect(await screen.findByText('Sold 1 ITC on BSE for ₹501.00.')).toBeTruthy();
  const [, request] = send.mock.calls.find(([, { method }]) => method === 'POST');
  expect(JSON.parse(request.body)).toEqual({ symbol: 'ITC', exchange: 'BSE', side: 'SELL', quantity: 1 });
});
