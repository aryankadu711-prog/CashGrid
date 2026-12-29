import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { asha, openApp } from './helpers/openApp.jsx';

// The chart draws on a canvas, which these tests don't have. The browser check covers it.
vi.mock('../src/components/StockChart.jsx', () => ({
  StockChart: ({ points }) => <p>Chart with {points.length} points</p>,
}));

const stocks = [
  { symbol: 'INFY', name: 'Infosys', pricePaise: 11000, previousClosePaise: 10000 },
  { symbol: 'NESTLEIND', name: 'Nestle India', pricePaise: 5000, previousClosePaise: 5000 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', pricePaise: 9000, previousClosePaise: 10000 },
];

const market = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks }],
  'GET /api/watchlist': [200, { symbols: ['TCS'] }],
  'GET /api/holdings': [200, { holdings: [{ ...stocks[0], quantity: 100, investedPaise: 1_000_000 }] }],
  ...Object.fromEntries(
    stocks.map((stock) => [
      `GET /api/stocks/${stock.symbol}/history`,
      [200, { stock, points: [{ time: 60, pricePaise: 10000 }] }],
    ]),
  ),
};

const list = () => within(screen.getByRole('region', { name: 'Stocks' }));
const panel = () => within(screen.getByRole('region', { name: 'Chosen stock' }));
const symbols = () => list().getAllByRole('listitem').map((item) => item.querySelector('span span').textContent);
const openTab = (name) => userEvent.click(screen.getByRole('button', { name }));

it('starts with the watchlist and shows its first stock', async () => {
  openApp('/dashboard', market);
  expect(await screen.findByRole('heading', { name: 'Tata Consultancy Services' })).toBeTruthy();
  expect(panel().getByText('-10.00%')).toBeTruthy();
  expect(await panel().findByText('Chart with 1 points')).toBeTruthy();
  expect(list().getAllByRole('listitem')).toHaveLength(1);
});

it('lists rising, falling and all stocks', async () => {
  openApp('/dashboard', market);
  await screen.findByRole('region', { name: 'Stocks' });

  await openTab('Rising');
  expect(symbols()).toEqual(['INFY']);
  await openTab('Falling');
  expect(symbols()).toEqual(['TCS']);
  await openTab('All');
  expect(symbols()).toEqual(['INFY', 'NESTLEIND', 'TCS']);
  expect(list().getByText('+10.00%')).toBeTruthy();
  expect(list().getByText('0.00%')).toBeTruthy();
});

it('searches all stocks by name and symbol', async () => {
  openApp('/dashboard', market);
  const search = await screen.findByLabelText('Search stocks');

  await userEvent.type(search, ' infos');
  expect(symbols()).toEqual(['INFY']); // even though it is not on the watchlist

  await userEvent.clear(search);
  await userEvent.type(search, 'xyz');
  expect(screen.getByText('No stocks match “xyz”.')).toBeTruthy();
});

it('chooses a stock, then adds it to the watchlist and removes it', async () => {
  openApp('/dashboard', { ...market, 'PUT /api/watchlist/INFY': [204], 'DELETE /api/watchlist/INFY': [204] });
  await screen.findByRole('region', { name: 'Stocks' });
  await openTab('All');
  await userEvent.click(list().getByRole('button', { name: /INFY/ }));
  expect(panel().getByRole('heading', { name: 'Infosys' })).toBeTruthy();

  await userEvent.click(panel().getByRole('button', { name: 'Add INFY to watchlist' }));
  await userEvent.click(await panel().findByRole('button', { name: 'Remove INFY from watchlist' }));
  expect(await panel().findByRole('button', { name: 'Add INFY to watchlist' })).toBeTruthy();
});

it('leaves the watchlist alone when saving fails', async () => {
  openApp('/dashboard', { ...market, 'DELETE /api/watchlist/TCS': [500, { error: 'Something went wrong' }] });
  await userEvent.click(await screen.findByRole('button', { name: 'Remove TCS from watchlist' }));

  expect((await screen.findByRole('alert')).textContent).toMatch(/Could not update your watchlist/);
  expect(symbols()).toEqual(['TCS']);
});

it('switches to dark mode and remembers it', async () => {
  openApp('/dashboard', market);
  const darkMode = await screen.findByRole('switch', { name: 'Dark mode' });
  expect(darkMode.getAttribute('aria-checked')).toBe('false');

  await userEvent.click(darkMode);
  expect(darkMode.getAttribute('aria-checked')).toBe('true');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(localStorage.getItem('theme')).toBe('dark');
});

it('goes to the login page when the login has run out', async () => {
  openApp('/dashboard', { ...market, 'GET /api/stocks': [401, { error: 'Please log in' }] });
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
});

it('offers another try when the stocks do not load', async () => {
  openApp('/dashboard', { ...market, 'GET /api/stocks': [500, { error: 'Something went wrong' }] });
  expect(await screen.findByText('We could not load the stocks.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
});

it('adds up cash and shares in the account summary', async () => {
  openApp('/dashboard', market);
  const account = within(await screen.findByRole('region', { name: 'Account value' }));

  // ₹1,00,000 in cash and 100 INFY at ₹110, bought at ₹100
  expect(await account.findByText('₹1,11,000.00')).toBeTruthy();
  expect(account.getByText('+₹1,000.00')).toBeTruthy();
});

it('still shows the stocks when the account summary does not load', async () => {
  openApp('/dashboard', { ...market, 'GET /api/holdings': [500, { error: 'Something went wrong' }] });
  expect(await screen.findByText('We could not load your account value.')).toBeTruthy();
  expect(list().getByText('TCS')).toBeTruthy();
});
