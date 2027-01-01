import { useEffect, useRef, useState } from 'react';

// The star next to a stock. It opens a window where the user picks the lists for this stock.
// market is the answer of useMarket.
export function WatchButton({ symbol, market }) {
  const [isOpen, setIsOpen] = useState(false);
  // Without this, an old error would still be there the next time.
  function close() {
    market.clearError();
    setIsOpen(false);
  }

  const isWatched = market.lists.some((list) => list.symbols.includes(symbol));

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Choose watchlists for ${symbol}`}
        title="Add to a watchlist"
        className="rounded-lg border border-line px-2.5 text-link outline-link hover:bg-soft"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-5"
          fill={isWatched ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        >
          <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z" />
        </svg>
      </button>
      {isOpen && <WatchDialog symbol={symbol} market={market} onClose={close} />}
    </>
  );
}

function WatchDialog({ symbol, market, onClose }) {
  const dialog = useRef(null);
  const isInAll = market.lists.every((list) => list.symbols.includes(symbol));

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="watch-title"
      className="m-auto w-[calc(100%-2rem)] max-w-xs rounded-xl bg-card p-5 text-ink shadow-xl backdrop:bg-black/60"
    >
      <h2 id="watch-title" className="text-xl font-semibold">Watch {symbol} in</h2>
      <ul className="mt-3 divide-y divide-line">
        {market.lists.map(({ number, name, symbols }) => {
          const isIn = symbols.includes(symbol);
          return (
            <li key={number}>
              <label className="flex cursor-pointer items-center justify-between gap-4 py-3 font-medium">
                <span className="min-w-0 wrap-anywhere">{name}</span>
                {/* The tick changes once the server has saved it. */}
                <input
                  type="checkbox"
                  checked={isIn}
                  onChange={() => (isIn ? market.unwatch : market.watch)(number, symbol)}
                  className="size-5 shrink-0 accent-link"
                />
              </label>
            </li>
          );
        })}
      </ul>
      {market.error && <p role="alert" className="mt-3 rounded-lg bg-down-soft px-4 py-3 text-down">{market.error}</p>}
      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => (isInAll ? market.unwatch : market.watch)('all', symbol)}
          className="rounded-lg border border-line px-4 py-2.5 font-medium outline-offset-2 outline-link hover:bg-soft"
        >
          {isInAll ? 'Unselect all' : 'Select all'}
        </button>
        <button
          type="button"
          onClick={() => dialog.current.close()}
          className="rounded-lg bg-action px-5 py-2.5 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90"
        >
          Done
        </button>
      </div>
    </dialog>
  );
}
