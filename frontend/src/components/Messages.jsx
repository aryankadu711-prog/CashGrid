import { usePrices } from '../context/PricesContext.jsx';

// Small messages in the corner on any page, such as when a waiting order goes through or an alert goes off.
// The empty list stays on the page so that screen readers announce each new message.
export function Messages() {
  const { messages, dismissMessage } = usePrices();

  return (
    <ul role="status" className="fixed inset-x-4 top-4 z-20 space-y-2 sm:left-auto sm:w-88">
      {messages.map(({ id, title, text, isBad }) => (
        <li key={id} className="flex items-start gap-3 rounded-xl border border-line bg-card p-4 shadow-xl">
          <span aria-hidden="true" className={`mt-1.5 size-2.5 shrink-0 rounded-full ${isBad ? 'bg-down' : 'bg-up'}`} />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{title}</p>
            <p className="text-sm text-muted">{text}</p>
          </div>
          <button
            type="button"
            aria-label="Close message"
            onClick={() => dismissMessage(id)}
            className="-m-1 rounded-full p-1 text-muted outline-link hover:text-ink"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M7 7l10 10M17 7L7 17" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}
