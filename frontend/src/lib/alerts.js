import { formatPaise } from './money.js';

// Such as "TCS rises to ₹3,200.00".
export const describeAlert = ({ symbol, direction, pricePaise }) =>
  `${symbol} ${direction === 'RISE' ? 'rises' : 'falls'} to ${formatPaise(pricePaise)}`;

// Such as "TCS rose to ₹3,204.10 on NSE", at the price of that moment.
export const describeReached = ({ symbol, direction, exchange, reachedPaise }) =>
  `${symbol} ${direction === 'RISE' ? 'rose' : 'fell'} to ${formatPaise(reachedPaise)} on ${exchange}`;
