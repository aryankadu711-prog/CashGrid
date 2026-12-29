import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { asha, openApp } from './helpers/openApp.jsx';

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
};

const watchlist = () => within(screen.getByRole('region', { name: 'Watchlist' }));
const allStocks = () => within(screen.getByRole('region', { name: 'All stocks' }));

it('shows prices and how much they changed', async () => {
  openApp('/dashboard', market);
  await screen.findByText('All stocks');

  expect(allStocks().getByText('₹110.00')).toBeTruthy();
  expect(allStocks().getByText('+10.00%')).toBeTruthy();
  expect(allStocks().getByText('0.00%')).toBeTruthy();
  expect(watchlist().getByText('-10.00%')).toBeTruthy();
});

it('searches by name and symbol', async () => {
  openApp('/dashboard', market);
  const search = await screen.findByLabelText('Search stocks');

  await userEvent.type(search, ' tata');
  expect(allStocks().getAllByRole('listitem')).toHaveLength(1);
  expect(allStocks().getByText('TCS')).toBeTruthy();

  await userEvent.clear(search);
  await userEvent.type(search, 'xyz');
  expect(screen.getByText('No stocks match “xyz”.')).toBeTruthy();
});

it('adds and removes a stock', async () => {
  openApp('/dashboard', {
    ...market,
    'PUT /api/watchlist/INFY': [204],
    'DELETE /api/watchlist/TCS': [204],
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Add INFY to watchlist' }));
  expect(await watchlist().findByText('INFY')).toBeTruthy();

  await userEvent.click(watchlist().getByRole('button', { name: 'Remove TCS from watchlist' }));
  expect(watchlist().queryByText('TCS')).toBeNull();
  expect(allStocks().getByRole('button', { name: 'Add TCS to watchlist' })).toBeTruthy();
});

it('leaves the watchlist alone when saving fails', async () => {
  openApp('/dashboard', { ...market, 'PUT /api/watchlist/INFY': [500, { error: 'Something went wrong' }] });
  await userEvent.click(await screen.findByRole('button', { name: 'Add INFY to watchlist' }));

  expect((await screen.findByRole('alert')).textContent).toMatch(/Could not update your watchlist/);
  expect(watchlist().queryByText('INFY')).toBeNull();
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
  expect(account.getByText('+₹1,000.00 (+10.00%)')).toBeTruthy();
});

it('still shows the stocks when the account summary does not load', async () => {
  openApp('/dashboard', { ...market, 'GET /api/holdings': [500, { error: 'Something went wrong' }] });
  expect(await screen.findByText('We could not load your account value.')).toBeTruthy();
  expect(allStocks().getByText('TCS')).toBeTruthy();
});

it('counts rising and falling stocks in the market grid', async () => {
  openApp('/dashboard', market);
  const grid = within(await screen.findByRole('region', { name: 'Practice market' }));

  expect(grid.getByText('1 up, 1 down, 1 unchanged')).toBeTruthy();
  expect(grid.getByRole('link', { name: /TCS/ }).getAttribute('href')).toBe('/stocks/TCS');
});
