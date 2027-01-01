import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { asha, emptyMarket, openApp } from './helpers/openApp.jsx';
import { fakeSocket } from './helpers/fakeSocket.js';

vi.mock('socket.io-client', () => ({ io: () => fakeSocket }));
beforeEach(() => sessionStorage.clear());

const answers = {
  ...emptyMarket,
  'GET /api/auth/me': [200, { user: asha }],
  'POST /api/chat': [
    200,
    {
      text: 'You own 1 stock:\n• 5 ITC, worth ₹2,000.00',
      links: [{ to: '/portfolio', label: 'Open Portfolio' }],
      suggestions: ['What was my best trade?'],
      symbol: 'ITC',
    },
  ],
};

it('lets Harshad say hi once', async () => {
  openApp('/orders', answers);
  expect(await screen.findByText('Hi Asha, I’m Harshad!')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Close Harshad’s hello' }));
  expect(screen.queryByText('Hi Asha, I’m Harshad!')).toBeNull();
  expect(sessionStorage.getItem('harshad-said-hi')).toBe('yes');
});

it('asks a question and shows the answer, its link and the next questions', async () => {
  openApp('/orders', answers);
  await userEvent.click(await screen.findByRole('button', { name: 'Chat with Harshad' }));
  vi.stubGlobal('fetch', vi.fn(fetch));
  const chat = within(screen.getByRole('dialog', { name: 'Chat with Harshad' }));
  await userEvent.type(chat.getByLabelText('Your question'), 'What do I own?{Enter}');

  expect(chat.getByText('What do I own?')).toBeTruthy();
  expect(await chat.findByText('5 ITC, worth ₹2,000.00')).toBeTruthy();
  expect(chat.getByRole('link', { name: 'Open Portfolio' }).getAttribute('href')).toBe('/portfolio');

  // The next question also sends the stock of the last answer.
  await userEvent.click(chat.getByRole('button', { name: 'What was my best trade?' }));
  await waitFor(() => {
    const calls = fetch.mock.calls.filter(([url]) => url === '/api/chat').map(([, { body }]) => JSON.parse(body));
    expect(calls).toEqual([{ message: 'What do I own?', symbol: null }, { message: 'What was my best trade?', symbol: 'ITC' }]);
  });
});

it('shows a problem, keeps the conversation when closed, and gives the keyboard back', async () => {
  openApp('/orders', { ...answers, 'POST /api/chat': [429, { error: 'That was a lot of questions!' }] });
  await userEvent.click(await screen.findByRole('button', { name: 'Chat with Harshad' }));
  await userEvent.click(screen.getByRole('button', { name: 'Sum up my trading' }));
  expect(await screen.findByText('That was a lot of questions!')).toBeTruthy();

  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  const button = screen.getByRole('button', { name: 'Chat with Harshad' });
  await waitFor(() => expect(document.activeElement).toBe(button));
  await userEvent.click(button);
  expect(screen.getByText('That was a lot of questions!')).toBeTruthy();
});
