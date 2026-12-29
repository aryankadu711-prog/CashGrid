import { act } from '@testing-library/react';

let handlers = {};

export const fakeSocket = {
  on(name, handler) {
    handlers[name] = handler;
  },
  close() {
    handlers = {};
  },
};

export const send = (name, data) => act(() => handlers[name](data));
export const sendPrices = (list) => send('prices', list);
