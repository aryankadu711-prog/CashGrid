const names = { NSE: 'National Stock Exchange', BSE: 'Bombay Stock Exchange' };

export function ExchangeSwitch({ exchange, onChange }) {
  return (
    <div role="group" aria-label="Exchange" className="inline-flex gap-2">
      {Object.keys(names).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={exchange === name}
          onClick={() => onChange(name)}
          className="rounded-full border border-line px-4 py-1.5 font-medium outline-offset-2 outline-link hover:bg-soft aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-action-ink"
        >
          {name}
        </button>
      ))}
    </div>
  );
}

// The strip at the top of a card that chooses between the NSE and BSE sections.
export function ExchangeBar({ exchange, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 max-sm:justify-between sm:px-6">
      <ExchangeSwitch exchange={exchange} onChange={onChange} />
      <p className="text-sm text-muted max-sm:hidden">{names[exchange]}, with simulated prices</p>
      <p className="text-sm text-muted sm:hidden">Simulated prices</p>
    </div>
  );
}
