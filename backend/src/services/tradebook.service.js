import writeExcelFile from 'write-excel-file/node';
import { Holding } from '../models/holding.model.js';
import { Order } from '../models/order.model.js';
import { getAnalytics } from './analytics.service.js';

const INDIA_AHEAD = 5.5 * 60 * 60 * 1000; // Excel has no time zones, so the times are written as Indian ones
const indianTime = (date) => new Date(date.getTime() + INDIA_AHEAD);
const add = (list, amountOf) => list.reduce((sum, item) => sum + amountOf(item), 0);

// The looks of a cell. [Red] is Excel's own way to colour numbers below zero.
const head = { fontWeight: 'bold', color: '#ffffff', backgroundColor: '#107c41' };
const money = (paise) => ({ type: Number, value: paise / 100, format: '#,##0.00' });
const gain = (paise) => ({ type: Number, value: paise / 100, format: '+#,##0.00;[Red]-#,##0.00;0.00' });
const date = (value) => ({ type: Date, value: indianTime(value), format: 'dd mmm yyyy' });
const time = (value) => ({ type: Date, value: indianTime(value), format: 'hh:mm:ss' });
const headRow = (names) => names.map((value) => ({ ...head, value }));
const widths = (list) => list.map((width) => ({ width }));

// What happened with each stock, such as { symbol, bought, sold, owned, soldProfitPaise, … }.
export function groupByStock(orders, sales, holdings) {
  return Object.entries(Object.groupBy(orders, ({ stock }) => stock.symbol))
    .map(([symbol, list]) => {
      const { name, sector, pricePaise } = list[0].stock;
      const holding = holdings.find(({ stock }) => stock.symbol === symbol);
      const owned = holding?.quantity ?? 0;
      const quantityOf = (side) => add(list.filter((order) => order.side === side), ({ quantity }) => quantity);
      return {
        symbol,
        name,
        sector,
        bought: quantityOf('BUY'),
        sold: quantityOf('SELL'),
        owned,
        soldProfitPaise: add(sales.filter((sale) => sale.symbol === symbol), ({ profitPaise }) => profitPaise),
        valuePaise: owned * pricePaise,
        ownedProfitPaise: owned * pricePaise - (holding?.investedPaise ?? 0),
      };
    })
    .sort((a, b) => b.soldProfitPaise + b.ownedProfitPaise - (a.soldProfitPaise + a.ownedProfitPaise));
}

function summarySheet({ user, orders, sales, stocks, startPaise }) {
  const spent = (side) => add(orders.filter((order) => order.side === side), ({ quantity, pricePaise }) => quantity * pricePaise);
  const inStocks = add(stocks, ({ valuePaise }) => valuePaise);
  const total = user.cashPaise + inStocks;
  const ranked = sales.toSorted((a, b) => b.profitPaise - a.profitPaise);
  const title = (value) => [{ ...head, value, columnSpan: 2 }, null];
  const describe = (sale) => (sale ? `${sale.symbol}: ${sale.quantity} sold` : 'No sales yet');

  return {
    sheet: 'Summary',
    columns: widths([34, 20, 24]),
    data: [
      [{ value: 'CashGrid trading report', fontWeight: 'bold', fontSize: 18 }],
      [`For ${user.name}. Practice trades with virtual money at simulated prices.`],
      [],
      title('Your account'),
      ['Cash you started with', money(startPaise)],
      ['Total value now', { ...money(total), fontWeight: 'bold' }],
      ['Overall profit or loss', { ...gain(total - startPaise), fontWeight: 'bold' }],
      ['Cash now', money(user.cashPaise)],
      ['Your stocks now', money(inStocks)],
      [],
      title('Your trades'),
      ['Orders', orders.length],
      ['Buys', orders.length - sales.length],
      ['Sells', sales.length],
      ['Money spent on buying', money(spent('BUY'))],
      ['Money received from selling', money(spent('SELL'))],
      [],
      title('Your results'),
      ['Profit or loss from sales', gain(add(sales, ({ profitPaise }) => profitPaise))],
      ['Profit or loss on stocks you own', gain(add(stocks, ({ ownedProfitPaise }) => ownedProfitPaise))],
      ['Sales with a profit', sales.filter(({ profitPaise }) => profitPaise > 0).length],
      ['Best sale', ranked.length > 0 ? gain(ranked[0].profitPaise) : null, describe(ranked[0])],
      ['Worst sale', ranked.length > 0 ? gain(ranked.at(-1).profitPaise) : null, describe(ranked.at(-1))],
    ],
  };
}

function stocksSheet(stocks) {
  return {
    sheet: 'By stock',
    stickyRowsCount: 1,
    columns: widths([14, 32, 18, 10, 10, 12, 18, 16, 20]),
    data: [
      headRow(['Symbol', 'Name', 'Sector', 'Bought', 'Sold', 'Own now', 'Profit from sales', 'Value now', 'Profit on shares owned']),
      ...stocks.map((stock) => [
        stock.symbol,
        stock.name,
        stock.sector ?? null,
        stock.bought,
        stock.sold,
        stock.owned,
        gain(stock.soldProfitPaise),
        money(stock.valuePaise),
        gain(stock.ownedProfitPaise),
      ]),
    ],
  };
}

function tradesSheet(orders, sales) {
  const profits = new Map(sales.map((sale) => [sale.id, sale.profitPaise]));
  return {
    sheet: 'All trades',
    stickyRowsCount: 1,
    columns: widths([13, 11, 14, 32, 10, 8, 10, 14, 16, 14]),
    data: [
      headRow(['Date', 'Time', 'Symbol', 'Name', 'Exchange', 'Side', 'Quantity', 'Price', 'Total', 'Profit']),
      ...orders.map(({ _id, createdAt, stock, exchange = 'NSE', side, quantity, pricePaise }) => [
        date(createdAt),
        time(createdAt),
        stock.symbol,
        stock.name,
        exchange,
        side,
        quantity,
        money(pricePaise),
        money(quantity * pricePaise),
        side === 'SELL' ? gain(profits.get(String(_id))) : null,
      ]),
    ],
  };
}

// Everything the user has traded, as an Excel file with three sheets.
export async function makeTradebook(user) {
  const [orders, holdings, { sales, startPaise }] = await Promise.all([
    Order.find({ user: user.id }).sort({ createdAt: 1, _id: 1 }).populate('stock').lean(),
    Holding.find({ user: user.id }).populate('stock').lean(),
    getAnalytics(user.id),
  ]);
  const stocks = groupByStock(orders, sales, holdings);
  const file = writeExcelFile([
    summarySheet({ user, orders, sales, stocks, startPaise }),
    stocksSheet(stocks),
    tradesSheet(orders, sales),
  ]);
  return file.toBuffer();
}
