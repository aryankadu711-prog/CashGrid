import { formatPaise } from '../lib/money.js';

// Says what was traded, at the price the server used.
// The empty element stays on the page so that screen readers announce the new text.
export function OrderDone({ order }) {
  return (
    <div role="status">
      {order && (
        <p className="mb-6 rounded-lg bg-emerald-50 px-4 py-3 text-emerald-900">
          {order.side === 'BUY' ? 'Bought' : 'Sold'} {order.quantity} {order.symbol} for{' '}
          {formatPaise(order.quantity * order.pricePaise)}.
        </p>
      )}
    </div>
  );
}
