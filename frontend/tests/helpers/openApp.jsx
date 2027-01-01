import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, vi } from 'vitest';
import { App } from '../../src/App.jsx';
import { AuthProvider } from '../../src/context/AuthContext.jsx';
import { ThemeProvider } from '../../src/context/ThemeContext.jsx';

// jsdom, the pretend browser in these tests, can't open or close <dialog> yet.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};
window.scrollTo = () => {};

export const asha = { id: '1', name: 'Asha', email: 'asha@example.com', cashPaise: 1_00_00_000 };

// The prices of one stock, as the server sends them. BSE is ₹1 higher.
export const pricesOf = (pricePaise, previousClosePaise) => ({
  NSE: { pricePaise, previousClosePaise },
  BSE: { pricePaise: pricePaise + 100, previousClosePaise: previousClosePaise + 100 },
});

// The five watchlists, as the server sends them, with these symbols in the first one.
export const watchlists = (...symbols) => ({
  lists: [1, 2, 3, 4, 5].map((number) => ({ number, name: `List ${number}`, symbols: number === 1 ? symbols : [] })),
});

export const emptyMarket = {
  'GET /api/stocks': [200, { stocks: [] }],
  'GET /api/watchlist': [200, watchlists()],
  'GET /api/holdings': [200, { holdings: [] }],
};

// What the server says about the plan of somebody without Pro.
export const freePlan = {
  isPro: false,
  proUntil: null,
  canTry: true,
  payWith: 'RAZORPAY',
  subscription: null,
  plans: [{ cycle: 'MONTHLY', pricePaise: 19_900 }, { cycle: 'YEARLY', pricePaise: 199_900 }],
};

// What a new user gets, unless a test says otherwise.
const nothingYet = {
  'GET /api/orders/waiting': [200, { waiting: [], finished: [] }],
  'GET /api/alerts': [200, { watching: [], reached: [] }],
  'GET /api/pro': [200, freePlan],
};

// An answer can be a function, for an answer that changes during the test.
const readAnswer = (answer) => (typeof answer === 'function' ? answer() : answer);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

// Opens the app at a URL with a pretend server.
// answers maps 'METHOD /path' to [status, body].
export function openApp(url, answers) {
  vi.stubGlobal('fetch', async (path, { method }) => {
    const [status, body] = readAnswer({ ...nothingYet, ...answers }[`${method} ${path}`]);
    return new Response(body && JSON.stringify(body), { status });
  });
  render(
    <MemoryRouter initialEntries={[url]}>
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}
