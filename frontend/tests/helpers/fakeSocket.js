import { act, waitFor } from '@testing-library/react';

let handlers = {};

export const fakeSocket = {
  on(name, handler) {
    handlers[name] = handler;
  },
  close() {
    handlers = {};
  },
};

// The page starts to listen a moment after it appears, so wait for that first.
export async function send(name, data) {
  await waitFor(() => {
    if (!handlers[name]) throw new Error(`The page does not listen to ${name}`);
  });
  act(() => handlers[name](data));
}
export const sendPrices = (list) => send('prices', list);
