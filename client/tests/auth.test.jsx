import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';

const asha = { id: '1', name: 'Asha', email: 'asha@example.com', cashPaise: 1_00_00_000 };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Opens the app at a URL with a pretend server.
// answers maps 'METHOD /path' to [status, body].
function openApp(url, answers) {
  vi.stubGlobal('fetch', async (path, { method }) => {
    const [status, body] = answers[`${method} ${path}`];
    return new Response(body && JSON.stringify(body), { status });
  });
  render(
    <MemoryRouter initialEntries={[url]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

const visitor = { 'GET /api/auth/me': [401, { error: 'Please log in' }] };

it('sends a visitor from the dashboard to the login page', async () => {
  openApp('/dashboard', visitor);
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
});

it('opens the dashboard after signing up', async () => {
  openApp('/signup', { ...visitor, 'POST /api/auth/signup': [201, { user: asha }] });

  await userEvent.type(screen.getByLabelText('Name'), 'Asha');
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

  expect(await screen.findByText('Hello, Asha')).toBeTruthy();
  expect(screen.getByText('₹1,00,000.00')).toBeTruthy();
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
  openApp('/dashboard', { 'GET /api/auth/me': [200, { user: asha }], 'POST /api/auth/logout': [204] });
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
});

it('offers another try when the server is down', async () => {
  openApp('/dashboard', { 'GET /api/auth/me': [500, { error: 'Something went wrong' }] });
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
});
