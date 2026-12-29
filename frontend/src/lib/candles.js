// Groups prices into candles. Each candle covers the same number of seconds and keeps
// four prices: the first (open), the highest, the lowest and the last (close).
// points must be oldest first, as { time, pricePaise }, with time in seconds.
export function toCandles(points, seconds) {
  const candles = [];
  for (const { time, pricePaise } of points) {
    const start = Math.floor(time / seconds) * seconds;
    const candle = candles.at(-1);

    if (candle?.time === start) {
      candle.high = Math.max(candle.high, pricePaise);
      candle.low = Math.min(candle.low, pricePaise);
      candle.close = pricePaise;
    } else {
      candles.push({
        time: start,
        open: pricePaise,
        high: pricePaise,
        low: pricePaise,
        close: pricePaise,
      });
    }
  }
  return candles;
}
