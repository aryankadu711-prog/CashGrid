import { Holding } from '../models/holding.model.js';
import { getAnalytics } from './analytics.service.js';
import { indianDay } from './dailyPrice.service.js';

const add = (list, amountOf) => list.reduce((sum, item) => sum + amountOf(item), 0);
const average = (list) => (list.length === 0 ? null : Math.round(add(list, (number) => number) / list.length));
const MONTHS = 12;

// The biggest fall from a highest point to a later low point. values: [{ day, valuePaise }], oldest first.
export function findBiggestFall(values) {
  let top = values[0];
  let worst = { share: 0, from: null, to: null };
  for (const value of values) {
    if (value.valuePaise > top.valuePaise) top = value;
    const share = 1 - value.valuePaise / top.valuePaise;
    if (share > worst.share) worst = { share, from: top.day, to: value.day };
  }
  return worst;
}

// The profit of the sales in groups, such as one group for each month.
function groupSales(sales, nameOf) {
  const groups = Object.entries(Object.groupBy(sales, nameOf));
  return groups.map(([name, list]) => ({ name, sales: list.length, profitPaise: add(list, (sale) => sale.profitPaise) }));
}

// holdings: [{ quantity, stock: { symbol, sector, pricePaise } }]
export function makeReport({ values, sales }, holdings) {
  const wins = sales.map((sale) => sale.profitPaise).filter((profit) => profit > 0);
  const losses = sales.map((sale) => sale.profitPaise).filter((profit) => profit < 0);

  const totalPaise = values.at(-1).valuePaise;
  const worth = holdings.map(({ quantity, stock }) => ({ stock, valuePaise: quantity * stock.pricePaise }));
  const largest = worth.length > 0 ? worth.reduce((a, b) => (b.valuePaise > a.valuePaise ? b : a)) : null;

  return {
    biggestFall: findBiggestFall(values),
    averageWinPaise: average(wins),
    averageLossPaise: average(losses),
    // The stock with the largest share of all the money, including cash.
    largest: largest && { symbol: largest.stock.symbol, share: largest.valuePaise / totalPaise },
    cashShare: 1 - add(worth, (item) => item.valuePaise) / totalPaise,
    sectors: new Set(holdings.map(({ stock }) => stock.sector)).size,
    // A name such as 2027-01 sorts by date. The newest month comes first.
    months: groupSales(sales, (sale) => indianDay(sale.soldAt).slice(0, 7))
      .sort((a, b) => b.name.localeCompare(a.name))
      .slice(0, MONTHS),
    stocks: groupSales(sales, (sale) => sale.symbol).sort((a, b) => b.profitPaise - a.profitPaise),
  };
}

export async function getReport(userId) {
  const [analytics, holdings] = await Promise.all([
    getAnalytics(userId),
    Holding.find({ user: userId }).populate('stock').lean(),
  ]);
  return makeReport(analytics, holdings);
}
