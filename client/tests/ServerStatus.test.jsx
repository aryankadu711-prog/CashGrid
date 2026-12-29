import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ServerStatus } from '../src/components/ServerStatus.jsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('shows the message from the server', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ message: 'Hello' }));
  render(<ServerStatus />);

  expect(screen.getByText('Contacting the server…')).toBeTruthy();
  expect(await screen.findByText('Hello')).toBeTruthy();
});

it('says so when the server cannot be reached', async () => {
  vi.stubGlobal('fetch', async () => {
    throw new Error('offline');
  });
  render(<ServerStatus />);

  expect(await screen.findByText(/Could not reach the server/)).toBeTruthy();
});
