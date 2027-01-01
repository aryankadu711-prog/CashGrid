import { Link } from 'react-router';

// One message. In Harshad's answers, each line that starts with • becomes a row of a list.
export function ChatMessage({ item, onOpenLink }) {
  if (item.from === 'user') {
    return (
      <p className="chat-item ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-action px-4 py-2.5 wrap-anywhere text-action-ink">
        <span className="sr-only">You: </span>
        {item.text}
      </p>
    );
  }

  const lines = item.text.split('\n').filter(Boolean);
  return (
    <div className="chat-item max-w-[92%] space-y-2 rounded-2xl rounded-bl-md bg-soft px-4 py-3 wrap-anywhere">
      <span className="sr-only">Harshad: </span>
      {lines.map((line, index) =>
        line.startsWith('• ') ? (
          <div key={index} className="flex gap-2.5">
            <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-link" />
            <p>{line.slice(2)}</p>
          </div>
        ) : (
          <p key={index}>{line}</p>
        ),
      )}
      {item.links?.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          {item.links.map(({ to, label }) => (
            <Link key={to} to={to} onClick={onOpenLink} className="font-medium text-link underline underline-offset-4 outline-offset-2 outline-link">
              {label}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}
