import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { asha, openApp } from './helpers/openApp.jsx';

const visitor = { 'GET /api/auth/me': [401, { error: 'Please log in' }] };

it.each([
  ['/', 'Learn to trade without risking real money', 'CashGrid'],
  ['/about', 'A safe place to learn how trading works', 'About | CashGrid'],
  ['/pricing', 'Free to learn, Pro to go deeper', 'Pricing | CashGrid'],
  ['/support', 'Support', 'Support | CashGrid'],
  ['/nope', 'Page not found', 'Page not found | CashGrid'],
])('shows %s to a visitor', async (url, heading, title) => {
  openApp(url, visitor);
  expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy();
  expect(document.title).toBe(title);
});

it('opens another page from the menu', async () => {
  openApp('/', visitor);
  await userEvent.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Support' }));
  expect(screen.getByRole('heading', { level: 1, name: 'Support' })).toBeTruthy();
});

it('offers a logged-in user the dashboard', async () => {
  openApp('/', { 'GET /api/auth/me': [200, { user: asha }] });
  expect((await screen.findByRole('link', { name: 'Go to your dashboard' })).getAttribute('href')).toBe('/dashboard');
});
