import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { asha, openApp, pricesOf, watchlists } from './helpers/openApp.jsx';

// The chart draws on a canvas, which these tests don't have. This one writes down its settings.
vi.mock('../src/components/StockChart.jsx', () => ({
  StockChart: ({ points, days, range, kind, showAverage }) => (
    <p>
      {range} {kind}, {range === '1D' ? points.length : days.length} steps{showAverage && ' with average'}
    </p>
  ),
}));

const itc = { symbol: 'ITC', name: 'ITC Limited', prices: pricesOf(50_000, 50_000) };
const candles = Array.from({ length: 300 }, (_, i) => ({
  time: new Date(Date.now() - (300 - i) * 86_400_000).toISOString().slice(0, 10),
  open: 40_000 + i * 30,
  high: 40_100 + i * 30,
  low: 39_900 + i * 30,
  close: 40_000 + i * 30,
}));
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks: [itc] }],
  'GET /api/watchlist': [200, watchlists('ITC')],
  'GET /api/holdings': [200, { holdings: [] }],
  'GET /api/stocks/ITC/history?exchange=NSE': [
    200,
    { exchange: 'NSE', stock: itc, points: [{ time: 60, pricePaise: 50_000 }] },
  ],
  'GET /api/stocks/ITC/candles?exchange=NSE': [200, { exchange: 'NSE', stock: itc, candles }],
};
const pick = (name) => userEvent.click(screen.getByRole('button', { name }));

it.each(['/dashboard', '/stocks/ITC'])('changes the range and type of the chart on %s', async (url) => {
  openApp(url, base);
  expect(await screen.findByText('1D line, 1 steps')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '50-day average' })).toBeNull();

  await pick('Candles');
  expect(screen.getByText(/Each candle is 15 minutes/)).toBeTruthy();
  await pick('1Y');
  expect(screen.getByText('1Y candles, 300 steps')).toBeTruthy();
  expect(screen.getByText(/Each candle is one day/)).toBeTruthy();
  await pick('50-day average');
  expect(screen.getByText('1Y candles, 300 steps with average')).toBeTruthy();
});

it('keeps the range and type when the exchange changes', async () => {
  openApp('/dashboard', {
    ...base,
    'GET /api/stocks/ITC/history?exchange=BSE': [200, { exchange: 'BSE', stock: itc, points: [] }],
    'GET /api/stocks/ITC/candles?exchange=BSE': [200, { exchange: 'BSE', stock: itc, candles: candles.slice(0, 9) }],
  });
  await screen.findByText('1D line, 1 steps');
  await pick('6M');
  await pick('Candles');
  await pick('BSE');
  expect(await screen.findByText('6M candles, 9 steps')).toBeTruthy();
});

it('explains what the past prices show', async () => {
  openApp('/stocks/ITC', base);
  const analysis = within(await screen.findByRole('region', { name: 'What the past shows' }));
  expect(await analysis.findByText(/rising trend/)).toBeTruthy();
  expect(analysis.getByText('Change in 1Y').nextSibling.textContent).toBe('+25.00%');
  expect(analysis.getByText('Highest ₹500.00')).toBeTruthy();
});

it('keeps the 1D chart when the daily prices do not load', async () => {
  openApp('/stocks/ITC', { ...base, 'GET /api/stocks/ITC/candles?exchange=NSE': [500, { error: 'Something went wrong' }] });
  expect(await screen.findByText('1D line, 1 steps')).toBeTruthy();
  expect(await screen.findByText('We could not load the analysis.')).toBeTruthy();
  await pick('5Y');
  expect(screen.getByText('We could not load the chart.')).toBeTruthy();
});
