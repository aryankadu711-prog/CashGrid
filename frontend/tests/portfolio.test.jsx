import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { best, describeSpread, splitBySector, summarise, worst } from '../src/lib/portfolio.js';
import { sendPrices } from './helpers/fakeSocket.js';
import { asha, openApp, pricesOf } from './helpers/openApp.jsx';

// Each stock was bought for ₹1,000 in all.
const own = (symbol, name, sector, quantity, pricePaise) => ({
  symbol,
  name,
  sector,
  quantity,
  investedPaise: 100_000,
  prices: pricesOf(pricePaise, 10_000),
});
const infy = own('INFY', 'Infosys', 'IT', 10, 12_000); // worth ₹1,200
const tcs = own('TCS', 'Tata Consultancy Services', 'IT', 10, 11_000); // worth ₹1,100
const sbin = own('SBIN', 'State Bank of India', 'Finance', 10, 7_000); // worth ₹700

const live = (holding) => ({ ...holding, ...holding.prices.NSE });
const base = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/holdings': [200, { holdings: [infy, sbin, tcs] }],
};
const names = (list) => within(screen.getByRole('list', { name: list })).queryAllByRole('link').map((link) => link.textContent);

it('adds up the value, the profit and the change since yesterday', () => {
  expect(summarise([infy, tcs, sbin].map(live))).toMatchObject({
    value: 300_000,
    invested: 300_000,
    profit: 0,
    sinceYesterday: 0,
  });
  expect(summarise([live(infy)])).toMatchObject({ profit: 20_000, profitShare: 0.2, sinceYesterdayShare: 0.2 });
  expect(summarise([])).toMatchObject({ value: 0, profitShare: 0, sinceYesterdayShare: 0 });
});

it('ranks profits and losses separately', () => {
  const { stocks } = summarise([infy, tcs, sbin].map(live));
  expect(best(stocks, 3).map((stock) => stock.symbol)).toEqual(['INFY', 'TCS']);
  expect(best(stocks, 1)).toHaveLength(1);
  expect(worst(stocks, 3).map((stock) => stock.symbol)).toEqual(['SBIN']);
});

it('splits the money by sector, largest first', () => {
  const split = splitBySector(summarise([sbin, infy, tcs].map(live)).stocks);
  expect(split.map(({ sector, value }) => [sector, value])).toEqual([
    ['IT', 230_000],
    ['Finance', 70_000],
  ]);
  expect(split[0].share + split[1].share).toBeCloseTo(1);
});

it('describes how spread out the money is', () => {
  const describeAll = (...list) => describeSpread(summarise(list.map(live)).stocks);
  expect(describeAll(infy)).toMatch(/All of your invested money is in Infosys/);
  expect(describeAll(infy, sbin)).toMatch(/Infosys is 63% of your portfolio/);
  expect(describeAll(infy, tcs, sbin)).toMatch(/77% of your portfolio is in one sector, IT/);
  const itc = own('ITC', 'ITC', 'Consumer', 10, 12_000);
  expect(describeAll(infy, sbin, itc)).toMatch(/3 stocks in 3 sectors/);
});

it('switches between the best and the worst stocks, and follows live prices', async () => {
  openApp('/portfolio', base);
  await screen.findByRole('heading', { name: 'Stocks you own' });
  expect(names('Best stocks')).toEqual(['Infosys', 'Tata Consultancy Services']);

  await userEvent.click(screen.getByRole('button', { name: 'Worst' }));
  expect(names('Worst stocks')).toEqual(['State Bank of India']);

  await sendPrices([{ symbol: 'SBIN', prices: pricesOf(13_000, 10_000) }]);
  expect(names('Worst stocks')).toEqual([]);
  expect(screen.getByText('None of your stocks is making a loss right now.')).toBeTruthy();
});

it('opens from the old holdings address, and explains an empty portfolio', async () => {
  openApp('/holdings', { ...base, 'GET /api/holdings': [200, { holdings: [] }] });
  expect(await screen.findByText(/don’t own any stocks yet/)).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Portfolio' })).toBeTruthy();
});
