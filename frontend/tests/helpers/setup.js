import { vi } from 'vitest';

// Runs before every test file. Replaces the live connection with a pretend one,
// which tests control with sendPrices() from fakeSocket.js.
vi.mock('socket.io-client', async () => {
  const { fakeSocket } = await import('./fakeSocket.js');
  return { io: () => fakeSocket };
});
