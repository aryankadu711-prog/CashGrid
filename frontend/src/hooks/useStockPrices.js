import { useApi } from './useApi.js';

const waiting = { status: 'loading' };

// Loads the past prices of one stock: minutes for the 1D chart, daily for the longer ones.
// stock is there as soon as the first answer has arrived.
export function useStockPrices(symbol, exchange) {
  const path = `/stocks/${encodeURIComponent(symbol)}`;
  const minutes = useApi(`${path}/history?exchange=${exchange}`);
  const daily = useApi(`${path}/candles?exchange=${exchange}`);

  // useApi keeps the old answer while a new one loads. After a switch to another stock or
  // exchange, say 'loading' instead, so that a chart never shows the wrong prices.
  function onlyCurrent(answer) {
    if (answer.status !== 'ready') return answer;
    const { data } = answer;
    return data.exchange === exchange && data.stock.symbol === symbol.toUpperCase() ? answer : waiting;
  }

  return { stock: minutes.data?.stock, minutes: onlyCurrent(minutes), daily: onlyCurrent(daily) };
}
