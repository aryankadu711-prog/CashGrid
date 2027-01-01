import { beforeEach, describe, expect, it } from 'vitest';
import { PriceSnapshot } from '../src/models/priceSnapshot.model.js';
import { starterStocks as stocks } from '../src/db/stocks.js';
import { answer } from '../src/services/chat/chat.service.js';
import { topics } from '../src/services/chat/topics.js';
import { clean, findPeriod, findStocks, findWhen, isClose } from '../src/services/chat/understand.js';
import { fillDailyPrices, getDailyCandles } from '../src/services/dailyPrice.service.js';
import { addMissingStocks } from '../src/services/stock.service.js';
import { User } from '../src/models/user.model.js';
import { newUser, useDatabase } from './helpers/db.js';

const now = Date.parse('2027-01-01T17:00:00+05:30'); // a Friday

describe('understanding a question', () => {
  const symbols = (text) => findStocks(clean(text), stocks).map(({ symbol }) => symbol);

  it('finds stocks by symbol, name, nickname and with a typing mistake', () => {
    expect(symbols('Price of TCS?')).toEqual(['TCS']);
    expect(symbols('compare Infosys, l&t and State Bank of India')).toEqual(['INFY', 'LT', 'SBIN']);
    expect(symbols('relaince and airtel')).toEqual(['RELIANCE', 'BHARTIARTL']);
    expect(symbols('how is the market today')).toEqual([]);
  });

  it('allows one typing mistake in longer words only', () => {
    expect(isClose('protfolio', 'portfolio')).toBe(true);
    expect(isClose('watchlst', 'watchlist')).toBe(true);
    expect(isClose('itc', 'its')).toBe(false);
    expect(isClose('orders', 'holder')).toBe(false);
  });

  it.each([
    ['5 March 2026', '2026-03-05'],
    ['on 5th of march', '2026-03-05'],
    ['march 5, 2025', '2025-03-05'],
    ['5/3/2026', '2026-03-05'],
    ['05-03-26', '2026-03-05'],
    ['2026-03-05', '2026-03-05'],
    ['yesterday', '2026-12-31'],
    ['kal', '2026-12-31'],
    ['last friday', '2026-12-25'],
    ['3 days ago', '2026-12-29'],
    ['a month ago', '2026-12-01'],
  ])('reads the day in "%s"', (text, day) => {
    expect(findWhen(clean(text), now)).toEqual({ day, time: null });
  });

  it('reads times in Indian time', () => {
    const time = (text) => new Date(findWhen(clean(text), now).time).toISOString();
    expect(time('yesterday at 2:30 pm')).toBe('2026-12-31T09:00:00.000Z');
    expect(time('12 am today')).toBe('2026-12-31T18:30:00.000Z');
    expect(time('at 9:15')).toBe('2027-01-01T03:45:00.000Z');
    expect(time('2 hours ago')).toBe('2027-01-01T09:30:00.000Z');
  });

  it('notices days and times that do not exist', () => {
    expect(findWhen('31 feb 2026', now)).toEqual({ wrong: true });
    expect(findWhen('today at 25:10', now)).toEqual({ wrong: true });
    expect(findWhen('top 5 market gainers', now)).toBeNull();
  });

  it('reads periods', () => {
    expect(findPeriod('in the last 6 months', now)).toEqual({ from: '2026-07-01', name: 'the last 6 months' });
    expect(findPeriod('over the last year', now)).toEqual({ from: '2026-01-01', name: 'the last year' });
    expect(findPeriod('in march 2025', now)).toEqual({ from: '2025-03-01', to: '2025-03-31', name: 'March 2025' });
    expect(findPeriod('6 months ago', now)).toBeNull();
  });
});

describe('Harshad', () => {
  useDatabase();
  let asha;
  const ask = async (message, symbol) => (await asha.post('/api/chat').send({ message, symbol })).body;
  const order = (symbol, side, quantity) => asha.post('/api/orders').send({ symbol, exchange: 'NSE', side, quantity });

  beforeEach(async () => {
    await addMissingStocks();
    asha = await newUser('asha');
  });

  it('needs a login and a question', async () => {
    const { default: request } = await import('supertest');
    const { app } = await import('../src/app.js');
    expect((await request(app).post('/api/chat').send({ message: 'hi' })).status).toBe(401);
    expect((await asha.post('/api/chat').send({ message: '  ' })).status).toBe(400);
    expect((await asha.post('/api/chat').send({ message: 'a'.repeat(301) })).status).toBe(400);
    expect((await asha.post('/api/chat').send({ message: { $ne: 1 } })).status).toBe(400);
  });

  it('gives the price of a day, and uses the last trading day for a weekend', async () => {
    await fillDailyPrices(now);
    const user = await User.findOne();
    const candles = await getDailyCandles('TCS', now);
    const friday = candles.find(({ time }) => time === '2026-03-06');
    const price = `₹${(friday.close / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

    const weekday = await answer(user, { message: 'TCS price on 6 March 2026' }, now);
    expect(weekday.text).toContain(`Friday, 6 March 2026, TCS closed at ${price}`);
    const weekend = await answer(user, { message: 'and on 8/3/2026?', symbol: 'TCS' }, now);
    expect(weekend.text).toContain('no trading on Sunday, 8 March 2026');
    expect(weekend.text).toContain(price);
    expect((await answer(user, { message: 'TCS price on 5 March 2028' }, now)).text).toContain('in the future');
    expect((await answer(user, { message: 'TCS price on 5 March 2010' }, now)).text).toContain('start on');
  });

  it('gives the exact price of a minute in the last week', async () => {
    const user = await User.findOne();
    const at = (time, paise) => ({ time: new Date(`2026-12-31T${time}:00+05:30`), prices: { TCS: paise } });
    await PriceSnapshot.insertMany([at('14:29', 300000), at('14:30', 312345), at('14:31', 320000)]);

    const { text } = await answer(user, { message: 'exact price of tcs yesterday at 2:30 pm' }, now);
    expect(text).toMatch(/^TCS was at ₹3,123\.45 on NSE at 2:30.pm on Thursday, 31 December 2026\.$/i);
    const later = await answer(user, { message: 'tcs price yesterday at 6 pm' }, now);
    expect(later.text).toContain('₹3,200.00');
    expect(later.text).toContain('It had not moved since 2:31');
  });

  it('sums up the trades of this user only', async () => {
    expect((await ask('sum up my trading')).text).toContain('not bought or sold anything yet');
    await order('ITC', 'BUY', 20);
    await order('ITC', 'SELL', 5);
    await (await newUser('ravi')).post('/api/orders').send({ symbol: 'TCS', exchange: 'NSE', side: 'BUY', quantity: 1 });

    const { text } = await ask('can u sum up my entire trading history');
    expect(text).toContain('2 orders: 1 buy and 1 sale');
    expect(text).not.toContain('Tata');
    expect((await ask('what do I own?')).text).toContain('15 ITC');
    expect((await ask('how many TCS do I own')).text).toContain('You don’t own any TCS right now, and you never traded it');
    const bought = (await ask('what did I buy today')).text;
    expect(bought).toContain('Bought 20 ITC');
    expect(bought).not.toContain('Sold');
  });

  it('remembers the stock of the last answer', async () => {
    const first = await ask('tell me about wipro');
    expect(first.symbol).toBe('WIPRO');
    expect((await ask('its bse price', first.symbol)).text).toContain('(WIPRO) is at');
    expect((await ask('its bse price', first.symbol)).text).toContain('on BSE');
  });

  it('explains the site, and gives no advice', async () => {
    expect((await ask('how do I set a stop loss?')).text).toContain('stop-loss sells by itself');
    expect((await ask('how can i buy a stock')).text).toContain('press Buy');
    expect((await ask('how do i cancel a buy order')).text).toContain('Cancel button');
    expect((await ask('should I buy TCS?')).text).toContain('can’t tell you what to buy');
    expect((await ask('will reliance go up tomorrow')).text).toContain('can’t tell you');
    const unknown = await ask('blorp');
    expect(unknown.text).toContain('I don’t know that one');
    expect(unknown.suggestions.length).toBeGreaterThan(0);
  });

  it('answers every question on his buttons', async () => {
    await fillDailyPrices();
    await order('ITC', 'BUY', 2);
    const asked = new Set();
    let todo = ['hi', 'help', 'What are NSE and BSE?', 'How do I use this website?', 'What did I buy this month?', 'TCS price yesterday'];
    while (todo.length > 0) {
      const question = todo.pop();
      asked.add(question);
      const { text, suggestions } = await ask(question);
      expect(text, question).not.toContain('I don’t know that one');
      todo = [...todo, ...suggestions.filter((item) => !asked.has(item) && !todo.includes(item))];
      if (asked.size > 60) break;
    }
  });

  it('has an answer for every topic', () => {
    for (const { words, text } of topics) {
      expect(words.length).toBeGreaterThan(0);
      expect(text.length).toBeGreaterThan(20);
    }
  });
});
