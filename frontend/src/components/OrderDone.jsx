import { formatPaise } from '../lib/money.js';

// Says what was traded, at the price the server used.
// The empty element stays on the page so that screen readers announce the new text.
export function OrderDone({ order }) {
  return (
    <div role="status">
      {order && (
        <p className="mb-6 rounded-lg bg-up-soft px-4 py-3 text-up">
          {order.side === 'BUY' ? 'Bought' : 'Sold'} {order.quantity} {order.symbol} on {order.exchange} for{' '}
          {formatPaise(order.quantity * order.pricePaise)}.
        </p>
      )}
    </div>
  );
}
