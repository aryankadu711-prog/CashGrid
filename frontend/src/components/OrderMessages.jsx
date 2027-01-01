import { usePrices } from '../context/PricesContext.jsx';
import { describeResult } from '../lib/waitingOrders.js';

// Small messages in the corner when a waiting order goes through or fails, on any page.
// The empty list stays on the page so that screen readers announce each new message.
export function OrderMessages() {
  const { messages, dismissMessage } = usePrices();

  return (
    <ul role="status" className="fixed inset-x-4 top-4 z-20 space-y-2 sm:left-auto sm:w-88">
      {messages.map((waiting) => {
        const isDone = waiting.status === 'DONE';
        return (
          <li key={waiting.id} className="flex items-start gap-3 rounded-xl border border-line bg-card p-4 shadow-xl">
            <span aria-hidden="true" className={`mt-1.5 size-2.5 shrink-0 rounded-full ${isDone ? 'bg-up' : 'bg-down'}`} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{isDone ? 'Your order went through' : 'Your order failed'}</p>
              <p className="text-sm text-muted">{describeResult(waiting)}</p>
            </div>
            <button
              type="button"
              aria-label="Close message"
              onClick={() => dismissMessage(waiting.id)}
              className="-m-1 rounded-full p-1 text-muted outline-link hover:text-ink"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M7 7l10 10M17 7L7 17" />
              </svg>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
