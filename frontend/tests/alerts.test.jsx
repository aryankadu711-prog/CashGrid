import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { send, sendPrices } from './helpers/fakeSocket.js';
import { asha, openApp, pricesOf, watchlists } from './helpers/openApp.jsx';

vi.mock('../src/components/StockChart.jsx', () => ({ StockChart: () => null })); // needs a canvas

const itc = { symbol: 'ITC', name: 'ITC Limited', sector: 'Consumer', prices: pricesOf(50_000, 50_000) };
const alert = { ...itc, id: 'a1', exchange: 'NSE', direction: 'RISE', pricePaise: 51_000, reachedAt: null, seen: false };
const reached = { ...alert, reachedAt: '2027-01-01T10:00:00.000Z', reachedPaise: 51_200 };
const base = {
  'GET /api/auth/me': [200, { user: { ...asha, isPro: true } }],
  'GET /api/stocks': [200, { stocks: [itc] }],
  'GET /api/watchlist': [200, watchlists()],
  'GET /api/stocks/ITC/history?exchange=NSE': [200, { exchange: 'NSE', stock: itc, points: [] }],
  'GET /api/holdings': [200, { holdings: [] }],
  'GET /api/alerts': [200, { watching: [alert], reached: [] }],
  'POST /api/alerts': [201, { alert }],
  'POST /api/alerts/seen': [204, null],
  'DELETE /api/alerts/a1': [204, null],
};

it('sets an alert from the bell next to a stock', async () => {
  openApp('/dashboard', base);
  await userEvent.click(await screen.findByRole('button', { name: 'Set a price alert for ITC' }));
  const fetch = vi.spyOn(globalThis, 'fetch');
  const dialog = within(screen.getByRole('dialog'));
  const price = dialog.getByRole('textbox', { name: 'Tell me when the price gets to' });
  expect(price.value).toBe('510.00'); // 2% above ₹500

  await userEvent.clear(price);
  await userEvent.click(dialog.getByRole('button', { name: 'Save alert' }));
  expect(dialog.getByRole('alert').textContent).toMatch(/Enter the price as a number/);

  await userEvent.click(dialog.getByRole('button', { name: '−5%' }));
  await userEvent.click(dialog.getByRole('button', { name: 'Save alert' }));
  expect(await screen.findByText('You get a message when ITC rises to ₹510.00.')).toBeTruthy();
  const [path, { body }] = fetch.mock.calls.find(([, { method }]) => method === 'POST');
  expect([path, JSON.parse(body)]).toEqual(['/api/alerts', { symbol: 'ITC', exchange: 'NSE', pricePaise: 47_500 }]);
});

it('shows the free plan what the bell does, and where to get it', async () => {
  openApp('/dashboard', { ...base, 'GET /api/auth/me': [200, { user: asha }] });
  await userEvent.click(await screen.findByRole('button', { name: 'Set a price alert for ITC' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.getByRole('heading', { name: /Never miss a price/ })).toBeTruthy();
  expect(dialog.getByRole('link', { name: 'See CashGrid Pro' }).getAttribute('href')).toBe('/pro');
  await userEvent.click(dialog.getByRole('button', { name: 'Not now' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('shows a message and a number on the bell when an alert goes off', async () => {
  openApp('/dashboard', base);
  await screen.findByRole('link', { name: 'Alerts' });
  await send('alertReached', { alert: reached });
  expect(screen.getByText('ITC rose to ₹512.00 on NSE')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Alerts, 1 new' })).toBeTruthy();
});

it('lists alerts, and stops counting the ones the user has seen', async () => {
  openApp('/alerts', { ...base, 'GET /api/alerts': [200, { watching: [alert], reached: [{ ...reached, id: 'a2' }] }] });
  expect(await screen.findByText(/Now ₹500.00, ₹10.00 to go/)).toBeTruthy();
  await sendPrices([{ symbol: 'ITC', prices: pricesOf(50_400, 50_000) }]);
  expect(screen.getByText(/Now ₹504.00, ₹6.00 to go/)).toBeTruthy();
  expect(screen.getByText('New')).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('link', { name: 'Alerts' })).toBeTruthy());
});

it('deletes an alert', async () => {
  openApp('/alerts', base);
  const button = await screen.findByRole('button', { name: 'Delete: When ITC rises to ₹510.00' });
  const fetch = vi.spyOn(globalThis, 'fetch');
  await userEvent.click(button);
  expect(fetch.mock.calls.map(([path, { method }]) => `${method} ${path}`)).toEqual(['DELETE /api/alerts/a1', 'GET /api/alerts']);
});
