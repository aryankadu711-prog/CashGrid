import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { asha, openApp } from './helpers/openApp.jsx';

// The chart draws on a canvas, which these tests don't have. This one writes down its last value.
vi.mock('../src/components/StockChart.jsx', () => ({
  StockChart: ({ days }) => <p>Chart of {days.length} days, ending at {days.at(-1).close}</p>,
}));

const sale = (id, symbol, profitPaise, profitShare) => ({
  id,
  symbol,
  name: `${symbol} Limited`,
  quantity: 2,
  soldAt: '2026-12-30T10:00:00Z',
  profitPaise,
  profitShare,
});
const results = {
  startPaise: 10_000_000,
  values: [
    { day: '2026-12-29', valuePaise: 10_050_000 },
    { day: '2026-12-30', valuePaise: 9_900_000 },
    { day: '2026-12-31', valuePaise: 10_200_000 },
  ],
  sales: [sale('1', 'ITC', 5_000, 0.05), sale('2', 'TCS', -2_000, -0.1), sale('3', 'SBIN', 9_000, 0.2)],
  salesProfitPaise: 12_000,
  buys: 4,
  mostTraded: { symbol: 'ITC', name: 'ITC Limited', orders: 3 },
};
const answers = (data) => ({ 'GET /api/auth/me': [200, { user: asha }], 'GET /api/analytics': [200, data] });
const names = (list) => within(screen.getByRole('list', { name: list })).queryAllByRole('link').map((link) => link.textContent);

it('shows the value over time and the facts', async () => {
  openApp('/analytics', answers(results));
  expect(await screen.findByText('Chart of 3 days, ending at 10200000')).toBeTruthy();
  expect(screen.getByText('+₹2,000.00 (+2.00%) since you started with ₹1,00,000.00')).toBeTruthy();
  expect(screen.getByText(/Highest ₹1,02,000.00, lowest ₹99,000.00/)).toBeTruthy();
  expect(screen.getByText('+₹120.00')).toBeTruthy();
  expect(screen.getByText('67%')).toBeTruthy();
  expect(screen.getByText('4 to buy, 3 to sell')).toBeTruthy();
});

it('switches between the best and the worst sales', async () => {
  openApp('/analytics', answers(results));
  await screen.findByRole('heading', { name: 'Your sales' });
  expect(names('Best sales')).toEqual(['SBIN Limited', 'ITC Limited']);
  await userEvent.click(screen.getByRole('button', { name: 'Worst' }));
  expect(names('Worst sales')).toEqual(['TCS Limited']);
});

it('explains what is missing before the first sale and the first order', async () => {
  openApp('/analytics', answers({ ...results, sales: [], salesProfitPaise: 0 }));
  expect(await screen.findByText(/haven’t sold anything yet/)).toBeTruthy();
  expect(screen.getByText('No sales yet')).toBeTruthy();
});

it('shows a new user where to start', async () => {
  openApp('/analytics', answers({ ...results, sales: [], buys: 0, mostTraded: null }));
  expect((await screen.findByRole('link', { name: 'Buy your first stock' })).getAttribute('href')).toBe('/markets');
});
