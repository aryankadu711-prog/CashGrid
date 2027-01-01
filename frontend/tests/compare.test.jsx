import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { compareStocks, readChoice } from '../src/lib/compare.js';
import { sendPrices } from './helpers/fakeSocket.js';
import { asha, openApp, pricesOf } from './helpers/openApp.jsx';

vi.mock('../src/components/CompareChart.jsx', () => ({
  CompareChart: ({ lines }) => <p>Chart of {lines.map(({ symbol }) => symbol).join(' and ')}</p>,
}));

const day = (time, open, close = open) => ({ time, open, close, high: Math.max(open, close), low: Math.min(open, close) });

it('counts growth from the first day that all stocks share', () => {
  const [a, b] = compareStocks(
    [
      { symbol: 'A', candles: [day('2026-11-01', 1), day('2026-12-10', 100, 110), day('2026-12-31', 110, 150)] },
      { symbol: 'B', candles: [day('2026-12-05', 1000), day('2026-12-10', 2000), day('2026-12-31', 1900, 1800)] },
    ],
    1,
  );
  expect(a.points.map(({ time }) => time)).toEqual(['2026-12-10', '2026-12-31']);
  expect(a.change).toBeCloseTo(0.5);
  expect(a).toMatchObject({ worthPaise: 1_500_000, highPaise: 150, lowPaise: 100 });
  expect(b.change).toBeCloseTo(-0.1);
});

it('reads the stocks from the address, and fills up to two', () => {
  const all = ['ITC', 'INFY', 'SBIN', 'TCS'];
  expect(readChoice(null, all)).toEqual(['TCS', 'INFY']);
  expect(readChoice('tcs', all)).toEqual(['TCS', 'INFY']);
  expect(readChoice('ITC,NOPE,ITC,SBIN,TCS,INFY', all)).toEqual(['ITC', 'SBIN', 'TCS']);
});

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(Date.now());
const stock = (symbol, name, price) => ({ symbol, name, sector: 'IT', prices: pricesOf(price, price) });
const stocks = [stock('INFY', 'Infosys', 11_000), stock('ITC', 'ITC Limited', 5_000), stock('TCS', 'Tata Consultancy', 12_000)];
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/stocks': [200, { stocks }],
  ...Object.fromEntries(
    stocks.map((item) => [`GET /api/stocks/${item.symbol}/candles?exchange=NSE`, [200, { exchange: 'NSE', stock: item, candles: [day(today, 10_000)] }]]),
  ),
};
const growth = () => within(screen.getByRole('list', { name: 'Growth' })).getAllByRole('listitem').map((item) => item.textContent);

it('compares two stocks, then three, and follows live prices', async () => {
  openApp('/compare?stocks=INFY', base);
  expect(await screen.findByText('Chart of INFY and TCS')).toBeTruthy();
  expect(growth()).toEqual(['INFY+10.00%', 'TCS+20.00%', 'Until now']);
  expect(screen.getByText(/did best over the last year, 10.00 percentage points ahead of Infosys/)).toBeTruthy();
  expect(screen.getByRole('cell', { name: '₹12,000.00' })).toBeTruthy(); // what ₹10,000 became

  await userEvent.selectOptions(screen.getByLabelText('Third stock'), 'ITC');
  expect(await screen.findByText('Chart of INFY and TCS and ITC')).toBeTruthy();
  await sendPrices([{ symbol: 'INFY', prices: pricesOf(15_000, 11_000) }]);
  expect(growth()).toEqual(['INFY+50.00%', 'TCS+20.00%', 'ITC-50.00%', 'Until now']);
});
