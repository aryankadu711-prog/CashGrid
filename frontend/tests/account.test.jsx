import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { asha, openApp, pricesOf } from './helpers/openApp.jsx';

const badge = (name, count, goal) => ({ name, text: `About ${name}`, count, goal });
const itc = { symbol: 'ITC', name: 'ITC Limited', sector: 'Consumer', prices: pricesOf(50_000, 50_000) };
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/holdings': [200, { holdings: [{ ...itc, quantity: 4, investedPaise: 160_000 }] }],
  'GET /api/account': [
    200,
    { memberId: 'CG12AB34', memberSince: '2026-12-29T10:00:00Z', badges: [badge('First step', 3, 1), badge('Regular', 3, 25)] },
  ],
};
const click = (name) => userEvent.click(screen.getByRole('button', { name }));
const sent = (fetch, path) => fetch.mock.calls.filter(([url]) => url === path).at(-1)?.[1];

it('shows the member, the funds and the badges', async () => {
  openApp('/account', base);
  expect(await screen.findByText('CG12AB34, member since December 2026')).toBeTruthy();
  expect(screen.getByText('₹1,02,000.00')).toBeTruthy(); // cash plus 4 × ₹500
  expect(screen.getByText('1 of 2 won')).toBeTruthy();
  const badges = within(screen.getByRole('list', { name: 'Badges' }));
  expect(badges.getByText('Won')).toBeTruthy();
  expect(badges.getByText('3 of 25')).toBeTruthy();
  expect(screen.getByRole('link', { name: /All your trades in Excel/ }).getAttribute('href')).toBe('/api/account/tradebook');
});

it('opens from the picture in the menu', async () => {
  openApp('/orders', { ...base, 'GET /api/orders': [200, { orders: [], limit: 100 }] });
  await userEvent.click(await screen.findByRole('link', { name: 'Account of Asha' }));
  expect(await screen.findByRole('heading', { name: 'Asha' })).toBeTruthy();
});

it('saves a new name', async () => {
  openApp('/account', { ...base, 'PATCH /api/account': [200, { user: { ...asha, name: 'Asha Rao' } }] });
  const fetch = vi.spyOn(globalThis, 'fetch');
  const input = await screen.findByLabelText('Name');
  await userEvent.clear(input);
  await userEvent.type(input, 'Asha Rao');
  await click('Save name');

  expect(await screen.findByRole('heading', { name: 'Asha Rao' })).toBeTruthy();
  expect(JSON.parse(sent(fetch, '/api/account').body)).toEqual({ name: 'Asha Rao' });
  expect(screen.getByText('Saved.')).toBeTruthy();
  expect(input.value).toBe('Asha Rao');
});

it('shows a wrong password next to its field, and empties the form once saved', async () => {
  const answers = {
    ...base,
    'POST /api/account/password': [400, { error: 'Please check the form', fields: { currentPassword: 'This is not your current password' } }],
  };
  openApp('/account', answers);
  const current = await screen.findByLabelText('Current password');
  await userEvent.type(current, 'wrong');
  await click('Save password');
  expect(await screen.findByText('This is not your current password')).toBeTruthy();

  answers['POST /api/account/password'] = [204, null];
  await click('Save password');
  expect(await screen.findByText('Saved. Your other devices are logged out.')).toBeTruthy();
  expect(current.value).toBe('');
});

it('asks before starting again', async () => {
  openApp('/account', {
    ...base,
    'GET /api/auth/me': [200, { user: { ...asha, cashPaise: 500 } }],
    'POST /api/account/start-again': [200, { user: asha }],
  });
  const fetch = vi.spyOn(globalThis, 'fetch');
  await screen.findByText('₹5.00');
  await click('Start again…');
  await click('Cancel');
  expect(sent(fetch, '/api/account/start-again')).toBeUndefined();

  await click('Start again…');
  await click('Delete and start again');
  expect(await screen.findByText('Your account is fresh. Good luck!')).toBeTruthy();
  await waitFor(() => expect(screen.getByText('₹1,00,000.00')).toBeTruthy());
});
