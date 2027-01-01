import { formatPaise } from './money.js';

// Turns what the user typed, such as "2,990.50", into paise. Gives null when it is not a price.
export function toPaise(text) {
  const clean = text.replaceAll(',', '').trim();
  return /^\d+(\.\d{1,2})?$/.test(clean) && Number(clean) > 0 ? Math.round(Number(clean) * 100) : null;
}

// The other way around, for an input: 299050 becomes "2990.50".
export const toInput = (paise) => (paise / 100).toFixed(2);

// What a waiting order does, such as "Buy 2 TCS when the price falls to ₹2,990.00".
export function describePlan({ side, kind, quantity, symbol, pricePaise }) {
  const verb = side === 'BUY' ? 'Buy' : 'Sell';
  const move = side === 'SELL' && kind === 'LIMIT' ? 'rises' : 'falls';
  return `${verb} ${quantity} ${symbol} when the price ${move} to ${formatPaise(pricePaise)}`;
}

// What became of it, in one sentence.
export function describeResult({ side, quantity, symbol, status, filledPaise, reason }) {
  if (status === 'DONE') {
    return `${side === 'BUY' ? 'Bought' : 'Sold'} ${quantity} ${symbol} at ${formatPaise(filledPaise)}`;
  }
  const verb = side === 'BUY' ? 'buy' : 'sell';
  return `Did not ${verb} ${quantity} ${symbol}. ${reason}.`;
}
