import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { asha, emptyMarket, openApp } from './helpers/openApp.jsx';

const visitor = { 'GET /api/auth/me': [401, { error: 'Please log in' }] };

it('sends a visitor from the dashboard to the login page', async () => {
  openApp('/dashboard', visitor);
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
});

it('opens the dashboard after signing up', async () => {
  openApp('/signup', { ...visitor, ...emptyMarket, 'POST /api/auth/signup': [201, { user: asha }] });

  await userEvent.type(screen.getByLabelText('Name'), 'Asha');
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

  expect(await screen.findByRole('heading', { name: 'Account value' })).toBeTruthy();
  expect(await screen.findByText('₹0.00')).toBeTruthy(); // the profit shows once the account has loaded
  expect(screen.getAllByText('₹1,00,000.00')).toHaveLength(2); // account value and virtual cash
});

it('shows each form error next to its field', async () => {
  openApp('/signup', {
    ...visitor,
    'POST /api/auth/signup': [400, { error: 'Please check the form', fields: { email: 'Enter a valid email' } }],
  });
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

  expect(await screen.findByText('Enter a valid email')).toBeTruthy();
  expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true');
});

it('shows a wrong password and lets the user try again', async () => {
  openApp('/login', { ...visitor, 'POST /api/auth/login': [401, { error: 'Wrong email or password' }] });
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

  expect((await screen.findByRole('alert')).textContent).toBe('Wrong email or password');
  expect(screen.getByRole('button', { name: 'Log in' }).disabled).toBe(false);
});

it('logs out', async () => {
  openApp('/dashboard', { 'GET /api/auth/me': [200, { user: asha }], ...emptyMarket, 'POST /api/auth/logout': [204] });
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
});

it('offers another try when the server is down', async () => {
  openApp('/dashboard', { 'GET /api/auth/me': [500, { error: 'Something went wrong' }] });
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
});

it('shows the password while the eye is open', async () => {
  openApp('/login', visitor);
  const input = await screen.findByLabelText('Password');
  await userEvent.type(input, 'correct horse');
  expect(input.type).toBe('password');

  await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect([input.type, input.value]).toEqual(['text', 'correct horse']);
  await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(input.type).toBe('password');
});
