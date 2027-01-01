import { lastMonths } from './ranges.js';

export const MOST_STOCKS = 3; // more lines on one chart are hard to follow

const START_PAISE = 10_000 * 100; // the "what if" amount: ₹10,000

// Turns prices into "how much did it grow since the start?", so that a ₹400 share and a
// ₹3,000 share fit on the same chart. stocks: [{ symbol, candles }, …], oldest candle first.
export function compareStocks(stocks, months) {
  const periods = stocks.map(({ candles }) => lastMonths(candles, months));
  // All of them start on the same day, even if one has a shorter past.
  const start = periods.map((period) => period[0].time).sort().at(-1);

  return stocks.map(({ symbol }, i) => {
    const period = periods[i].filter(({ time }) => time >= start);
    const from = period[0].open; // the same start as the analysis on the stock page
    const change = period.at(-1).close / from - 1;
    return {
      symbol,
      points: period.map(({ time, close }) => ({ time, value: close / from - 1 })),
      change,
      worthPaise: Math.round(START_PAISE * (1 + change)),
      highPaise: Math.max(...period.map(({ high }) => high)),
      lowPaise: Math.min(...period.map(({ low }) => low)),
    };
  });
}

// Reads the stocks from an address such as ?stocks=TCS,INFY. Fills up to two, because
// comparing needs at least two. usual are the symbols to fill up with.
export function readChoice(text, symbols, usual = ['TCS', 'INFY', ...symbols]) {
  const wanted = (text ?? '').toUpperCase().split(',').filter((symbol) => symbols.includes(symbol));
  const choice = [...new Set(wanted)].slice(0, MOST_STOCKS);
  for (const symbol of usual) {
    if (choice.length >= 2) break;
    if (symbols.includes(symbol) && !choice.includes(symbol)) choice.push(symbol);
  }
  return choice;
}
