import { formatPercent } from '../lib/money.js';

export const changeOf = ({ pricePaise, previousClosePaise }) =>
  (pricePaise - previousClosePaise) / previousClosePaise;

// How much a price moved since yesterday, such as +1.24%.
// The arrow and the sign say the same as the color, for people who can't tell the colors apart.
export function Change({ stock }) {
  const change = changeOf(stock);
  const color = change > 0 ? 'text-up' : change < 0 ? 'text-down' : 'text-muted';

  return (
    <span className={`whitespace-nowrap ${color}`}>
      {change !== 0 && <span aria-hidden="true">{change > 0 ? '▲ ' : '▼ '}</span>}
      <span>{formatPercent(change)}</span>
    </span>
  );
}
