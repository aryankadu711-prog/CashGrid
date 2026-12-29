const names = { NSE: 'National Stock Exchange', BSE: 'Bombay Stock Exchange' };

export function ExchangeSwitch({ exchange, onChange }) {
  return (
    <div role="group" aria-label="Exchange" className="inline-flex rounded-lg border border-line p-0.5">
      {Object.keys(names).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={exchange === name}
          onClick={() => onChange(name)}
          className="rounded-md px-5 py-1.5 font-semibold text-muted outline-link hover:text-ink aria-pressed:bg-picked aria-pressed:text-ink"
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
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-6">
      <ExchangeSwitch exchange={exchange} onChange={onChange} />
      <p className="text-sm text-muted">{names[exchange]}, with simulated prices</p>
    </div>
  );
}
