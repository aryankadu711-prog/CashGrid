// India's two big stock exchanges. The same share can be bought on one and sold on the other.
export const EXCHANGES = ['NSE', 'BSE'];

// The database holds the NSE price. The BSE price is made up from it: up to 0.05% higher
// or lower, because the two exchanges never agree exactly. The same NSE price always gives
// the same BSE price, so old prices can be worked out too, without saving them twice.
export function bsePrice(nsePaise) {
  const gap = ((nsePaise * 31) % 101) - 50; // a whole number from -50 to 50
  return Math.max(1, nsePaise + Math.round((nsePaise * gap) / 100_000));
}

export const priceOn = { NSE: (paise) => paise, BSE: bsePrice };

// Turns a list of NSE prices into prices on the chosen exchange.
export function pointsOn(exchange, points) {
  return points.map(({ time, pricePaise }) => ({ time, pricePaise: priceOn[exchange](pricePaise) }));
}

// Gives { NSE: { pricePaise, previousClosePaise }, BSE: { … } } for one stock.
export function pricesOf({ pricePaise, previousClosePaise }) {
  return Object.fromEntries(
    EXCHANGES.map((exchange) => [
      exchange,
      {
        pricePaise: priceOn[exchange](pricePaise),
        previousClosePaise: priceOn[exchange](previousClosePaise),
      },
    ]),
  );
}
