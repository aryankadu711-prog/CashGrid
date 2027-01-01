import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { sendPrices } from './helpers/fakeSocket.js';
import { asha, openApp, pricesOf } from './helpers/openApp.jsx';

const stocks = [
  { symbol: 'INFY', name: 'Infosys', sector: 'IT', prices: pricesOf(11000, 10000) },
  { symbol: 'SBIN', name: 'State Bank of India', sector: 'Finance', prices: pricesOf(9000, 10000) },
  { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', prices: pricesOf(5000, 5000) },
];
const trends = (exchange) => [200, { exchange, trends: { INFY: [10000, 10500], SBIN: [10000, 9500] } }];
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks }],
  'GET /api/stocks/trends?exchange=NSE': trends('NSE'),
  'GET /api/stocks/trends?exchange=BSE': trends('BSE'),
};

const cards = () => within(screen.getByRole('list', { name: 'Stocks' })).getAllByRole('link');
const pick = (name) => userEvent.click(screen.getByRole('button', { name }));

it('shows a card for each stock, and moves its price', async () => {
  openApp('/markets', base);
  expect(await screen.findByText('₹110.00')).toBeTruthy();
  expect(cards()).toHaveLength(3);
  expect(cards()[0].getAttribute('href')).toBe('/stocks/INFY?exchange=NSE');

  await sendPrices([{ symbol: 'INFY', prices: pricesOf(12000, 10000) }]);
  expect(screen.getByText('₹120.00')).toBeTruthy();
  expect(screen.getByText('+20.00%')).toBeTruthy();
});

it('shows one sector at a time', async () => {
  openApp('/markets', base);
  await screen.findByText('Infosys');
  await pick('IT');
  expect(cards()).toHaveLength(2);
  expect(screen.queryByText('State Bank of India')).toBeNull();

  await pick('All');
  expect(cards()).toHaveLength(3);
});

it('switches to BSE', async () => {
  openApp('/markets', base);
  await screen.findByText('Infosys');
  await pick('BSE');
  expect(screen.getByText('₹111.00')).toBeTruthy();
  expect(cards()[0].getAttribute('href')).toBe('/stocks/INFY?exchange=BSE');
});

it('still shows the cards when the small charts do not load', async () => {
  openApp('/markets', { ...base, 'GET /api/stocks/trends?exchange=NSE': [500, { error: 'Something went wrong' }] });
  expect(await screen.findByText('Infosys')).toBeTruthy();
  expect(cards()).toHaveLength(3);
});
