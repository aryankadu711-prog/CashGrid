import { DailyPrice } from '../models/dailyPrice.model.js';
import { Order } from '../models/order.model.js';
import { User } from '../models/user.model.js';
import { indianDay } from './dailyPrice.service.js';

const add = (list, amountOf) => list.reduce((sum, item) => sum + amountOf(item), 0);

// The money an order moved. Buying takes cash out, so it counts as negative.
const cashFrom = ({ side, quantity, pricePaise }) => (side === 'BUY' ? -1 : 1) * quantity * pricePaise;

// Goes through the orders again, oldest first, as if each day happened once more.
// days: [{ day: '2026-12-31', prices: { TCS: 312400 } }, …], oldest first, ending today.
// Gives the total value at the end of each day, and the profit of each sale.
export function replay(orders, days, startPaise) {
  let cashPaise = startPaise;
  const owned = {}; // such as { TCS: { quantity: 5, investedPaise: 1562000 } }
  const prices = {}; // the last known price of each stock
  const sales = [];

  function run(order) {
    const { symbol, name } = order.stock;
    const { quantity, pricePaise } = order;
    const shares = (owned[symbol] ??= { quantity: 0, investedPaise: 0 });
    cashPaise += cashFrom(order);
    prices[symbol] = pricePaise;

    if (order.side === 'BUY') {
      shares.quantity += quantity;
      shares.investedPaise += quantity * pricePaise;
      return;
    }

    // What the sold shares cost: the same sum as sell() in order.service.js.
    const costPaise = Math.round((shares.investedPaise * quantity) / shares.quantity);
    shares.quantity -= quantity;
    shares.investedPaise -= costPaise;
    sales.push({
      id: String(order._id),
      symbol,
      name,
      quantity,
      soldAt: order.createdAt,
      profitPaise: quantity * pricePaise - costPaise,
      profitShare: (quantity * pricePaise) / costPaise - 1,
    });
  }

  let next = 0; // the first order that has not run yet
  const values = days.map(({ day, prices: closing }) => {
    while (next < orders.length && indianDay(orders[next].createdAt) <= day) {
      run(orders[next]);
      next += 1;
    }
    Object.assign(prices, closing); // a stock without a price that day keeps its last one
    const inStocks = add(Object.entries(owned), ([symbol, { quantity }]) => quantity * prices[symbol]);
    return { day, valuePaise: cashPaise + inStocks };
  });

  return { values, sales };
}

// The stock with the most orders, or null when there are no orders.
function findMostTraded(orders) {
  const groups = Object.values(Object.groupBy(orders, ({ stock }) => stock.symbol));
  if (groups.length === 0) return null;
  const largest = groups.reduce((a, b) => (b.length > a.length ? b : a));
  return { symbol: largest[0].stock.symbol, name: largest[0].stock.name, orders: largest.length };
}

// Everything on the Analytics page, worked out from the user's orders.
export async function getAnalytics(userId, now = Date.now()) {
  const [user, orders] = await Promise.all([
    User.findById(userId).lean(),
    Order.find({ user: userId }).sort({ createdAt: 1, _id: 1 }).populate('stock').lean(),
  ]);

  // Undoing every order gives the cash that the user started with.
  const startPaise = user.cashPaise - add(orders, cashFrom);
  const stocks = [...new Map(orders.map(({ stock }) => [stock.symbol, stock])).values()];
  const today = indianDay(now);

  let past = [];
  if (orders.length > 0) {
    past = await DailyPrice.find({ day: { $gte: indianDay(orders[0].createdAt), $lt: today } })
      .select(['day', ...stocks.map(({ symbol }) => `candles.${symbol}.close`)])
      .sort({ day: 1 })
      .lean();
  }

  const days = past.map(({ day, candles }) => ({
    day,
    prices: Object.fromEntries(Object.entries(candles ?? {}).map(([symbol, { close }]) => [symbol, close])),
  }));
  // Today is not finished, so it uses the prices of this moment.
  days.push({ day: today, prices: Object.fromEntries(stocks.map((stock) => [stock.symbol, stock.pricePaise])) });

  const { values, sales } = replay(orders, days, startPaise);
  return {
    startPaise,
    values,
    sales,
    salesProfitPaise: add(sales, (sale) => sale.profitPaise),
    buys: orders.length - sales.length,
    mostTraded: findMostTraded(orders),
  };
}
