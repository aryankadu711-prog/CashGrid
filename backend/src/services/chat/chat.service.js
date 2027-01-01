import { PriceAlert } from '../../models/priceAlert.model.js';
import { PriceSnapshot } from '../../models/priceSnapshot.model.js';
import { Order } from '../../models/order.model.js';
import { WaitingOrder } from '../../models/waitingOrder.model.js';
import { getAnalytics } from '../analytics.service.js';
import { getDailyCandles, indianDay } from '../dailyPrice.service.js';
import { candlesOn, priceOn, pricesOf } from '../exchange.service.js';
import { listHoldings } from '../order.service.js';
import { listStocks } from '../stock.service.js';
import { getLists } from '../watchlist.service.js';
import { findTopic } from './topics.js';
import { clean, findPeriod, findStocks, findWhen, makeHas } from './understand.js';

// Harshad, the chatbot. He follows rules and looks everything up in the database, so a
// number in his answer is never a guess. He uses no outside AI service.
// Every answer is { text, links, suggestions, symbol }. symbol lets "and yesterday?" work.

const MINUTE = 60 * 1000;

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const percents = new Intl.NumberFormat('en-IN', { style: 'percent', minimumFractionDigits: 2, signDisplay: 'exceptZero' });
const money = (paise) => rupees.format(paise / 100);
const percent = (share) => percents.format(share);
const dayNames = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const showDay = (day) => dayNames.format(new Date(day));
const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const showTime = (time) => clock.format(time);
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const gainOrLoss = (paise) =>
  paise === 0 ? 'no profit or loss' : paise < 0 ? `a loss of ${money(-paise)}` : `a profit of ${money(paise)}`;
const moved = (share) => (share > 0 ? `up ${percent(share).slice(1)}` : share < 0 ? `down ${percent(-share).slice(1)}` : 'unchanged');
const list = (lines) => lines.map((line) => `• ${line}`).join('\n');
const add = (items, amountOf) => items.reduce((sum, item) => sum + amountOf(item), 0);

const stockLink = ({ symbol }) => ({ to: `/stocks/${encodeURIComponent(symbol)}`, label: `Open ${symbol}` });

const usual = ['Sum up my trading', 'Which stocks rose most today?', 'How do I set a stop-loss?'];

// ---- Prices ----

const changeToday = ({ pricePaise, previousClosePaise }) => pricePaise / previousClosePaise - 1;

function priceNow(stock, exchange, now) {
  const prices = pricesOf(stock)[exchange];
  return {
    text: `${stock.name} (${stock.symbol}) is at ${money(prices.pricePaise)} on ${exchange} right now, ${showTime(now)}. It is ${moved(changeToday(prices))} since yesterday’s ${money(prices.previousClosePaise)}.`,
    links: [stockLink(stock)],
    suggestions: [`How did ${stock.symbol} do in the last year?`, `${stock.symbol} price yesterday`, `How many ${stock.symbol} do I own?`],
    symbol: stock.symbol,
  };
}

// One sentence about the price at a moment in the past.
async function priceThen(stock, exchange, { day, time }, now) {
  const today = indianDay(now);
  if (day > today || time > now) return `${showDay(day)}${time ? `, ${showTime(time)},` : ''} is still in the future, and I can’t see that far.`;

  let note = '';
  if (time) {
    // Prices rest while nobody has the app open, so the last one before that minute still counted.
    const field = `prices.${stock.symbol}`;
    const snapshot = await PriceSnapshot.findOne({ time: { $lte: new Date(time) }, [field]: { $exists: true } })
      .sort({ time: -1 })
      .select(`time ${field}`)
      .lean();
    if (snapshot) {
      const price = money(priceOn[exchange](snapshot.prices[stock.symbol]));
      const age = time - snapshot.time.getTime();
      const since = age >= 5 * MINUTE ? ` It had not moved since ${showTime(snapshot.time)} on ${showDay(indianDay(snapshot.time))}.` : '';
      return `${stock.symbol} was at ${price} on ${exchange} at ${showTime(time)} on ${showDay(day)}.${since}`;
    }
    note = `I have no price for that exact minute${now - time > 7 * 24 * 60 * MINUTE ? ', because I keep those for one week' : ''}. Here is the whole day. `;
  }

  const candles = candlesOn(exchange, await getDailyCandles(stock.symbol, now));
  const candle = candles.findLast((item) => item.time <= day);
  if (!candle) {
    return candles.length === 0
      ? `I have no past prices for ${stock.symbol} yet.`
      : `My prices for ${stock.symbol} start on ${showDay(candles[0].time)}, so I don’t know that day.`;
  }
  if (candle.time !== day) note = `There was no trading on ${showDay(day)}, so here is the last day before it. `;
  const isOpen = candle.time === today;
  return `${note}On ${showDay(candle.time)}, ${stock.symbol} ${isOpen ? 'is now at' : 'closed at'} ${money(candle.close)} on ${exchange}. It opened at ${money(candle.open)}, and moved between ${money(candle.low)} and ${money(candle.high)}.`;
}

// How a stock did over a period, or null when there are no past prices.
async function lookBack(stock, exchange, period, now) {
  const all = candlesOn(exchange, await getDailyCandles(stock.symbol, now));
  const candles = all.filter(({ time }) => time >= period.from && (!period.to || time <= period.to));
  if (candles.length === 0) return null;
  const isOver = period.to && period.to < indianDay(now);
  const nowPaise = isOver ? candles.at(-1).close : pricesOf(stock)[exchange].pricePaise;
  const highest = candles.reduce((a, b) => (b.high > a.high ? b : a));
  const lowest = candles.reduce((a, b) => (b.low < a.low ? b : a));
  return { change: nowPaise / candles[0].open - 1, fromPaise: candles[0].open, nowPaise, highest, lowest };
}

// ---- The user's own trading ----

const ownValue = ({ quantity, stock }) => quantity * stock.pricePaise;

const describeHolding = (holding) => {
  const profit = ownValue(holding) - holding.investedPaise;
  return `${holding.quantity} ${holding.stock.symbol}, worth ${money(ownValue(holding))} (${percent(profit / holding.investedPaise)})`;
};

const noTrades = {
  text: 'You have not bought or sold anything yet. Your ₹1,00,000 of virtual cash is waiting! Open a stock and press Buy to place your first order.',
  links: [{ to: '/markets', label: 'Find a stock' }],
  suggestions: ['How do I buy a stock?', 'Which stocks rose most today?', 'What is a share?'],
};

async function sumUp({ user, now }) {
  const [analytics, holdings, orders, waiting] = await Promise.all([
    getAnalytics(user.id, now),
    listHoldings(user.id),
    Order.find({ user: user.id }).sort({ createdAt: 1 }).lean(),
    WaitingOrder.countDocuments({ user: user.id, status: 'WAITING' }),
  ]);
  if (orders.length === 0) return noTrades;

  const { sales, buys, salesProfitPaise, startPaise, values, mostTraded } = analytics;
  const value = values.at(-1).valuePaise;
  const lines = [
    `You started with ${money(startPaise)}, and your account is worth ${money(value)} now: ${gainOrLoss(value - startPaise)} (${percent(value / startPaise - 1)}).`,
    `Since ${showDay(indianDay(orders[0].createdAt))} you placed ${plural(orders.length, 'order')}: ${plural(buys, 'buy')} and ${plural(sales.length, 'sale')}. Together they moved ${money(add(orders, (order) => order.quantity * order.pricePaise))}.`,
  ];
  if (sales.length > 0) {
    const sorted = [...sales].sort((a, b) => b.profitPaise - a.profitPaise);
    const wins = sales.filter((sale) => sale.profitPaise > 0).length;
    lines.push(`Your sales made ${gainOrLoss(salesProfitPaise)}, and ${wins} of ${sales.length} ended with a profit.`);
    const [first, last] = [sorted[0], sorted.at(-1)];
    if (first.profitPaise > 0) lines.push(`Best sale: ${first.quantity} ${first.symbol}, ${gainOrLoss(first.profitPaise)}.`);
    if (last.profitPaise < 0) lines.push(`Worst sale: ${last.quantity} ${last.symbol}, ${gainOrLoss(last.profitPaise)}.`);
  }
  if (holdings.length > 0) {
    const open = add(holdings, ownValue) - add(holdings, (holding) => holding.investedPaise);
    lines.push(`You own ${plural(holdings.length, 'stock')} now, with ${gainOrLoss(open)} so far.`);
  }
  if (orders.length > 1) lines.push(`You traded ${mostTraded.name} most, with ${plural(mostTraded.orders, 'order')}.`);
  lines.push(`You have ${money(user.cashPaise)} in cash${waiting > 0 ? `, and ${plural(waiting, 'order')} waiting for a price` : ''}.`);

  return {
    text: `Here is your whole trading story, ${user.name.split(' ')[0]}:\n${list(lines)}`,
    links: [{ to: '/analytics', label: 'Open Analytics' }, { to: '/orders', label: 'See all orders' }],
    suggestions: ['What do I own?', 'What were my last orders?', 'What was my best trade?'],
  };
}

async function showCash({ user }) {
  const holdings = await listHoldings(user.id);
  const inStocks = add(holdings, ownValue);
  return {
    text: `You have ${money(user.cashPaise)} of virtual cash. With ${money(inStocks)} in stocks, your account is worth ${money(user.cashPaise + inStocks)}.`,
    links: [{ to: '/account', label: 'Open Account' }],
    suggestions: ['What do I own?', 'Sum up my trading'],
  };
}

async function showHoldings({ user }) {
  const holdings = await listHoldings(user.id);
  if (holdings.length === 0) return { ...noTrades, text: 'You don’t own any stocks right now. Open a stock and press Buy to get one.' };
  const sorted = holdings.sort((a, b) => ownValue(b) - ownValue(a));
  const invested = add(holdings, (holding) => holding.investedPaise);
  const profit = add(holdings, ownValue) - invested;
  return {
    text: `You own ${plural(holdings.length, 'stock')}, worth ${money(invested + profit)} together. That is ${gainOrLoss(profit)} (${percent(profit / invested)}).\n${list(sorted.map(describeHolding))}`,
    links: [{ to: '/portfolio', label: 'Open Portfolio' }],
    suggestions: [`How did ${sorted[0].stock.symbol} do in the last month?`, 'Sum up my trading'],
  };
}

async function showHolding({ user, now }, stock) {
  const [holdings, orders, analytics] = await Promise.all([
    listHoldings(user.id),
    Order.find({ user: user.id, stock: stock._id }).lean(),
    getAnalytics(user.id, now),
  ]);
  const sales = analytics.sales.filter((sale) => sale.symbol === stock.symbol);
  const sold = sales.length > 0 ? ` Your ${stock.symbol} sales made ${gainOrLoss(add(sales, (sale) => sale.profitPaise))}.` : '';
  const holding = holdings.find((item) => item.stock.symbol === stock.symbol);
  const times = orders.length === 0 ? 'and you never traded it' : `but you traded it ${plural(orders.length, 'time')} before`;
  return {
    text: holding
      ? `You own ${describeHolding(holding)}. You paid ${money(holding.investedPaise)}, about ${money(Math.round(holding.investedPaise / holding.quantity))} a share, so that is ${gainOrLoss(ownValue(holding) - holding.investedPaise)}.${sold}`
      : `You don’t own any ${stock.symbol} right now, ${times}.${sold}`,
    links: [stockLink(stock)],
    suggestions: [`${stock.symbol} price now`, `How did ${stock.symbol} do in the last year?`],
    symbol: stock.symbol,
  };
}

async function showOrders({ user, when, period, stocks, has }) {
  const filter = { user: user.id };
  const [buys, sells] = [has('buy', 'bought'), has('sell', 'sold')];
  if (buys !== sells) filter.side = buys ? 'BUY' : 'SELL';
  if (stocks.length > 0) filter.stock = { $in: stocks.map((stock) => stock._id) };
  let name = 'Your newest orders';
  if (when && !when.wrong) {
    const start = Date.parse(`${when.day}T00:00:00+05:30`);
    filter.createdAt = { $gte: new Date(start), $lt: new Date(start + 24 * 60 * MINUTE) };
    name = `Your orders on ${showDay(when.day)}`;
  } else if (period) {
    filter.createdAt = { $gte: new Date(period.from === '0000-00-00' ? 0 : `${period.from}T00:00:00+05:30`) };
    if (period.to) filter.createdAt.$lt = new Date(Date.parse(`${period.to}T00:00:00+05:30`) + 24 * 60 * MINUTE);
    name = `Your orders in ${period.name}`;
  }
  const isFirst = has('first');
  const direction = isFirst ? 1 : -1;
  if (isFirst) name = 'Your first order';
  const [orders, count] = await Promise.all([
    Order.find(filter).sort({ createdAt: direction, _id: direction }).limit(isFirst ? 1 : 8).populate('stock').lean(),
    Order.countDocuments(filter),
  ]);
  if (count === 0) {
    return when || period || stocks.length > 0 || filter.side ? { text: 'I found no orders for that.', suggestions: ['What were my last orders?'] } : noTrades;
  }
  const lines = orders.map(
    ({ side, quantity, stock, exchange, pricePaise, createdAt }) =>
      `${side === 'BUY' ? 'Bought' : 'Sold'} ${quantity} ${stock.symbol} at ${money(pricePaise)} on ${exchange}, ${showDay(indianDay(createdAt))}, ${showTime(createdAt)}`,
  );
  return {
    text: `${name}${filter.side ? `, only the ${buys ? 'buys' : 'sales'}` : ''} (${count > orders.length ? `${orders.length} of ${count}` : `${count} in all`}):\n${list(lines)}`,
    links: [{ to: '/orders', label: 'See all orders' }],
    suggestions: ['Sum up my trading', 'What was my best trade?'],
  };
}

async function showSale({ user, now, has }) {
  const { sales } = await getAnalytics(user.id, now);
  if (sales.length === 0) return { text: 'You have not sold anything yet, so there is no best or worst trade.', suggestions: ['What do I own?', 'How do I sell a stock?'] };
  const isWorst = has('worst', 'biggest loss', 'lost most');
  const sale = sales.reduce((a, b) => (isWorst === b.profitPaise < a.profitPaise ? b : a));
  return {
    text: `Your ${isWorst ? 'worst' : 'best'} sale was ${sale.quantity} ${sale.name} on ${showDay(indianDay(sale.soldAt))}, with ${gainOrLoss(sale.profitPaise)} (${percent(sale.profitShare)}).`,
    links: [{ to: '/analytics', label: 'Open Analytics' }],
    suggestions: [isWorst ? 'What was my best trade?' : 'What was my worst trade?', 'Sum up my trading'],
    symbol: sale.symbol,
  };
}

async function showWaiting({ user }) {
  const orders = await WaitingOrder.find({ user: user.id, status: 'WAITING' }).sort({ createdAt: -1 }).limit(10).populate('stock').lean();
  if (orders.length === 0) return { text: 'You have no orders waiting for a price.', suggestions: ['What is a limit order?', 'How do I set a stop-loss?'] };
  const lines = orders.map(({ side, kind, quantity, stock, pricePaise }) => {
    const direction = side === 'SELL' && kind === 'LIMIT' ? 'rises' : 'falls';
    return `${side === 'BUY' ? 'Buy' : 'Sell'} ${quantity} ${stock.symbol} when it ${direction} to ${money(pricePaise)}`;
  });
  return { text: `These orders are waiting:\n${list(lines)}`, links: [{ to: '/orders', label: 'Open Orders' }] };
}

async function showAlerts({ user }) {
  const alerts = await PriceAlert.find({ user: user.id, reachedAt: null }).sort({ createdAt: -1 }).limit(10).populate('stock').lean();
  if (alerts.length === 0) return { text: 'You have no price alerts right now. Press the bell on a stock to set one.', links: [{ to: '/alerts', label: 'Open Alerts' }] };
  const lines = alerts.map(({ stock, direction, pricePaise }) => `${stock.symbol} ${direction === 'RISE' ? 'rises' : 'falls'} to ${money(pricePaise)}`);
  return { text: `I’m watching for these:\n${list(lines)}`, links: [{ to: '/alerts', label: 'Open Alerts' }] };
}

async function showWatchlists({ user }) {
  const lists = await getLists(user.id);
  return {
    text: `Your watchlists:\n${list(lists.map(({ name, symbols }) => `${name}: ${symbols.join(', ') || 'empty'}`))}`,
    links: [{ to: '/dashboard', label: 'Open Dashboard' }],
  };
}

// ---- The whole market ----

function showMovers({ all, exchange, has }) {
  const isFalling = has('loser', 'losers', 'fell', 'falling', 'fall', 'down', 'worst', 'dropped', 'lost');
  const sorted = all
    .map((stock) => ({ stock, prices: pricesOf(stock)[exchange] }))
    .map((item) => ({ ...item, change: changeToday(item.prices) }))
    .sort((a, b) => (isFalling ? a.change - b.change : b.change - a.change))
    .filter(({ change }) => (isFalling ? change < 0 : change > 0))
    .slice(0, 5);
  if (sorted.length === 0) return { text: `No stock is ${isFalling ? 'down' : 'up'} since yesterday.` };
  return {
    text: `These ${isFalling ? 'fell' : 'rose'} most on ${exchange} since yesterday:\n${list(sorted.map(({ stock, prices, change }) => `${stock.name}: ${money(prices.pricePaise)} (${percent(change)})`))}`,
    links: [{ to: '/markets', label: 'Open Markets' }],
    suggestions: [isFalling ? 'Which stocks rose most today?' : 'Which stocks fell most today?', `Tell me about ${sorted[0].stock.symbol}`],
    symbol: sorted[0].stock.symbol,
  };
}

function showExtreme({ all, exchange, has }) {
  const isCheap = has('cheapest', 'lowest price');
  const sorted = [...all].sort((a, b) => (isCheap ? a.pricePaise - b.pricePaise : b.pricePaise - a.pricePaise)).slice(0, 3);
  return {
    text: `The ${isCheap ? 'lowest' : 'highest'} prices on ${exchange} now:\n${list(sorted.map((stock) => `${stock.name}: ${money(pricesOf(stock)[exchange].pricePaise)}`))}\nA low price for one share does not make a company small or cheap. Companies cut themselves into different numbers of shares.`,
    links: [{ to: '/markets', label: 'Open Markets' }],
    suggestions: [`Tell me about ${sorted[0].symbol}`, 'What is a share?'],
    symbol: sorted[0].symbol,
  };
}

function showMarket({ all, exchange }) {
  const changes = all.map((stock) => changeToday(pricesOf(stock)[exchange]));
  const up = changes.filter((change) => change > 0).length;
  const down = changes.filter((change) => change < 0).length;
  const average = add(changes, (change) => change) / changes.length;
  return {
    text: `On ${exchange} today, ${up} stocks are up and ${down} are down since yesterday. On average they are ${moved(average)}.`,
    links: [{ to: '/markets', label: 'Open Markets' }],
    suggestions: ['Which stocks rose most today?', 'Which stocks fell most today?'],
  };
}

const sectorWords = {
  Finance: ['bank', 'banks', 'banking', 'finance', 'financial'],
  IT: ['it stocks', 'it companies', 'it sector', 'software', 'tech stocks', 'technology'],
  Energy: ['energy', 'power stocks', 'oil'],
  Health: ['health', 'pharma', 'medicine'],
  Consumer: ['consumer', 'fmcg'],
  Infrastructure: ['infrastructure', 'cement', 'infra'],
};

function showList({ all, exchange }, sector) {
  const stocks = sector ? all.filter((stock) => stock.sector === sector) : all;
  const lines = stocks.map((stock) => {
    const prices = pricesOf(stock)[exchange];
    return `${stock.name}: ${money(prices.pricePaise)} (${percent(changeToday(prices))})`;
  });
  return {
    text: sector
      ? `CashGrid has ${plural(stocks.length, 'stock')} in ${sector}:\n${list(lines)}`
      : `CashGrid has ${plural(stocks.length, 'stock')}: ${stocks.map(({ symbol }) => symbol).join(', ')}.`,
    links: [{ to: '/markets', label: 'Open Markets' }],
    suggestions: [`Tell me about ${stocks[0].symbol}`, 'How is the market today?'],
  };
}

// ---- One or more stocks ----

const aYear = (now) => findPeriod('last year', now);

async function showPast(question, period) {
  const { stocks, exchange, now } = question;
  const results = await Promise.all(
    stocks.map(async (stock) => ({ stock, past: await lookBack(stock, exchange, period, now) })),
  );
  const known = results.filter(({ past }) => past);
  if (known.length === 0) return { text: 'I have no past prices for that yet.' };

  if (known.length === 1) {
    const [{ stock, past }] = known;
    return {
      text: `Over ${period.name}, ${stock.name} went from ${money(past.fromPaise)} to ${money(past.nowPaise)} on ${exchange}: ${moved(past.change)}.\n${list([
        `Highest: ${money(past.highest.high)} on ${showDay(past.highest.time)}`,
        `Lowest: ${money(past.lowest.low)} on ${showDay(past.lowest.time)}`,
      ])}`,
      links: [stockLink(stock), { to: `/compare?stocks=${encodeURIComponent(stock.symbol)}`, label: 'Compare it' }],
      suggestions: [`${stock.symbol} price now`, `How did ${stock.symbol} do in the last month?`],
      symbol: stock.symbol,
    };
  }

  const sorted = known.sort((a, b) => b.past.change - a.past.change);
  return {
    text: `Over ${period.name}, ${sorted[0].stock.name} did best:\n${list(sorted.map(({ stock, past }) => `${stock.name}: ${percent(past.change)}, to ${money(past.nowPaise)}`))}`,
    links: [{ to: `/compare?stocks=${stocks.slice(0, 3).map(({ symbol }) => encodeURIComponent(symbol)).join()}`, label: 'See them on one chart' }],
    symbol: sorted[0].stock.symbol,
  };
}

async function showPrices({ stocks, exchange, when, now }) {
  if (!when || (when.day === indianDay(now) && !when.time)) {
    if (stocks.length === 1) return priceNow(stocks[0], exchange, now);
    return { text: `Right now on ${exchange}:\n${list(stocks.map((stock) => {
      const prices = pricesOf(stock)[exchange];
      return `${stock.name}: ${money(prices.pricePaise)} (${percent(changeToday(prices))} since yesterday)`;
    }))}`, symbol: stocks[0].symbol };
  }
  const answers = await Promise.all(stocks.slice(0, 5).map((stock) => priceThen(stock, exchange, when, now)));
  return {
    text: answers.length === 1 ? answers[0] : list(answers),
    links: [stockLink(stocks[0])],
    suggestions: [`${stocks[0].symbol} price now`, `How did ${stocks[0].symbol} do in the last year?`],
    symbol: stocks[0].symbol,
  };
}

async function describeStock(question) {
  const { stocks: [stock], exchange, now } = question;
  const [past, own] = [await lookBack(stock, exchange, aYear(now), now), await showHolding(question, stock)];
  const year = past
    ? ` Over the last year it is ${moved(past.change)}, between ${money(past.lowest.low)} and ${money(past.highest.high)}.`
    : '';
  return { ...priceNow(stock, exchange, now), text: `${priceNow(stock, exchange, now).text} It is in the ${stock.sector} sector.${year}\n\n${own.text}` };
}

// ---- Small talk and help ----

const abilities = list([
  'The price of any stock, now or on a past day and time: “ITC price yesterday at 3 pm”',
  'How stocks did: “How did TCS do in the last 6 months?” or “Compare INFY and TCS”',
  'Your trading: “Sum up my trading”, “What do I own?”, “What did I buy today?”',
  'How CashGrid works: “How do I set a stop-loss?”',
]);

const jokes = [
  'Why did the share go to the doctor? It had a bad drop!',
  'My favourite exercise? Watching prices go up and down. It counts as lifting!',
  'I asked a candle chart for advice. It said that things looked a little red.',
];

const explain = (topic) => ({ text: topic.text, links: topic.link ? [topic.link] : [], suggestions: usual });

// Reads the question and picks the answer. The first rule that fits wins, so the order matters.
function choose(question) {
  const { text, has, stocks, when, period, user, now } = question;
  const first = user.name.split(' ')[0];
  const count = text.split(' ').length;
  const isMine = /\b(i|my|mine|ive|im)\b/.test(text);
  const topic = findTopic(has);

  if (when?.wrong) return { text: 'That day or time doesn’t exist, as far as I know. Try something like “TCS price on 5 March 2026 at 2:30 pm”.' };

  if (count <= 4 && has('hi', 'hello', 'hey', 'hii', 'namaste', 'yo', 'good morning', 'good evening', 'good afternoon') && stocks.length === 0) {
    return { text: `Hi ${first}! Ask me about a price, your trades, or how something works here.`, suggestions: usual };
  }
  if (has('thanks', 'thank you', 'thank', 'thx', 'great', 'awesome', 'ok', 'okay', 'good', 'nice', 'cool', 'wow') && count <= 5 && stocks.length === 0) return { text: `Happy to help, ${first}!`, suggestions: usual };
  if (has('bye', 'goodbye', 'good night') && count <= 4) return { text: `Bye ${first}! I’m here whenever you need me.` };
  if (has('how are you') && count <= 5) return { text: 'I’m doing great, thank you! The prices keep me busy. What would you like to know?', suggestions: usual };
  if (/\b(who|what) are (you|u)\b|\byour name\b|\bare (you|u) (a |an )?(real|human|bot|ai|robot)\b/.test(text)) {
    return { text: `I’m Harshad, CashGrid’s helper. I’m a computer program, not a person. I look up real numbers from CashGrid, so I don’t guess. I can tell you:\n${abilities}`, suggestions: usual };
  }
  if (/\bwhat (can|do) (you|u)\b/.test(text) || (has('help') && count <= 3)) return { text: `Here is what I can tell you:\n${abilities}`, suggestions: usual };

  if (/\bwho (made|built|created|wrote)\b/.test(text)) return { text: 'The maker of CashGrid built me, together with the rest of this site. I run on CashGrid’s own server.', suggestions: usual };
  if (has('joke', 'bored', 'funny')) return { text: jokes[Math.floor(now / 1000) % jokes.length], suggestions: ['Tell me another joke', ...usual.slice(0, 2)] };

  // Advice and the future are the two things he must not make up.
  if (/\b(should i|shall i|worth buying|good (time )?to (buy|sell)|(best|which|what) (stock|stocks|share|shares).*(to buy|to invest|to sell|should)|recommend|suggest|predict|tip|tips|going to (rise|fall)|will .*(rise|fall|go up|go down|increase|decrease|grow|be))\b/.test(text)) {
    return {
      text: `I can’t tell you what to buy or sell, or what a price will do next. Nobody knows that, and prices here move at random.${stocks.length > 0 ? ` But I can show you how ${stocks[0].symbol} did so far.` : ' But I can show you how stocks did so far.'}`,
      suggestions: stocks.length > 0 ? [`How did ${stocks[0].symbol} do in the last year?`, `Tell me about ${stocks[0].symbol}`] : usual,
      symbol: stocks[0]?.symbol,
    };
  }

  const asksHow = /\b(how (do|can|to|does)|where (do|can|is|are)|can i|explain|meaning|what does|why)\b/.test(text);
  const asksWhat = /\b(what is|what are|whats|define)\b/.test(text);
  if (topic && asksHow && !has('summarise', 'summarize', 'summary', 'sum up') && !/\bhow do (i|my) (stand|look)\b/.test(text)) return explain(topic);
  if (topic && asksWhat && !isMine && !when && !period && stocks.length === 0 && !has('price', 'rose', 'fell', 'gainers', 'losers', 'highest', 'lowest')) return explain(topic);

  if (has('best trade', 'worst trade', 'best sale', 'worst sale')) return showSale(question);
  if (isMine || has('summary', 'summarise', 'summarize', 'sum up')) {
    if (has('summary', 'summarise', 'summarize', 'sum up', 'trading history', 'entire history', 'whole history', 'how am i doing', 'my performance', 'report', 'my trading', 'overview', 'details of my account', 'about my account', 'my history')) return sumUp(question);
    if (has('best', 'worst', 'biggest')) return showSale(question);
    if (has('waiting', 'pending', 'limit orders', 'stop-loss', 'stop loss')) return showWaiting(question);
    if (has('alert', 'alerts')) return showAlerts(question);
    if (has('watchlist', 'watchlists', 'watching')) return showWatchlists(question);
    if (stocks.length > 0 && has('profit', 'loss', 'earn', 'earned')) return showHolding(question, stocks[0]);
    if (/\b(did i|have i|i (bought|sold)|(last|first) (order|orders|trade|trades))\b/.test(text) || has('orders', 'trades', 'bought', 'sold')) return showOrders(question);
    if (stocks.length > 0 && !has('price')) return showHolding(question, stocks[0]);
    if (has('cash', 'balance', 'money', 'funds', 'account value', 'net worth', 'worth')) return showCash(question);
    if (has('own', 'portfolio', 'holdings', 'holding', 'stocks', 'shares', 'have')) return showHoldings(question);
    if (has('profit', 'loss', 'earn', 'earned', 'made', 'history')) return sumUp(question);
  }

  const asksPast = has('highest', 'lowest', 'high', 'low', 'grow', 'grew', 'growth', 'return', 'returns', 'perform', 'performed', 'performance', 'trend', 'compare', 'better', 'versus', 'vs', 'did', 'done', 'doing', 'history');
  if (stocks.length > 0) {
    if (period || (asksPast && !when)) return showPast(question, period ?? aYear(now));
    if (when || has('price', 'bhav', 'rate', 'cost', 'value', 'now', 'current', 'quote') || stocks.length > 1) return showPrices(question);
    return describeStock(question);
  }

  if (has('cheapest', 'most expensive', 'costliest', 'highest price', 'lowest price')) return showExtreme(question);
  if (has('gainer', 'gainers', 'loser', 'losers', 'rose', 'rising', 'fell', 'falling', 'movers', 'top stocks', 'went up', 'went down', 'best', 'worst', 'up', 'down')) return showMovers(question);
  const sector = Object.keys(sectorWords).find((name) => has(...sectorWords[name]));
  if (sector) return showList(question, sector);
  if (/\b(all|list|which|how many|available) .*(stocks|shares|companies)\b/.test(text)) return showList(question);
  if (has('market', 'markets', 'nifty', 'sensex') && !topic?.words.includes('market order')) return showMarket(question);
  if (/\b(what|which) (time|day|date)\b|\btime (is it|now)\b/.test(text)) return { text: `It is ${showTime(now)} on ${showDay(indianDay(now))} in India.`, suggestions: usual };
  if (topic) return explain(topic);

  if (has('price', 'rate') || when) {
    return { text: 'Which stock do you mean? Type its name too, such as “Infosys price yesterday”.', suggestions: ['Infosys price now', 'TCS price yesterday', 'Show all stocks'] };
  }
  return { text: 'Sorry, I don’t know that one. I know CashGrid, its prices and your trades. Try one of these, or type “help” to see all that I can do.', suggestions: usual };
}

// message is what the user typed. symbol is the stock of the last answer, or nothing.
export async function answer(user, { message, symbol }, now = Date.now()) {
  const text = clean(message);
  const all = await listStocks();
  const has = makeHas(text);
  const when = findWhen(text, now);
  const period = findPeriod(text, now);

  let stocks = findStocks(text, all);
  // "And yesterday?" or "how did it do last year?" is about the stock of the last answer.
  const pointsBack = /\b(it|its|that|this stock|this one)\b/.test(text) || ((when || period || /\b(price|highest|lowest|bse|nse)\b/.test(text)) && text.split(' ').length <= 6);
  if (stocks.length === 0 && symbol && pointsBack && !/\b(my|i|market|stocks|time|what is)\b/.test(text)) {
    stocks = all.filter((stock) => stock.symbol === symbol);
  }

  const exchange = has('bse') ? 'BSE' : 'NSE';
  const { text: reply, links = [], suggestions = [], symbol: about } = await choose({ user, text, has, all, stocks, when, period, exchange, now });
  return { text: reply, links, suggestions, symbol: about ?? null };
}
