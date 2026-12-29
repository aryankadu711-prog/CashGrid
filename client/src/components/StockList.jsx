import { useState } from 'react';
import { StockRow } from './StockRow.jsx';

export function StockList({ stocks, watched, saving, onAdd, onRemove, onBuy }) {
  const [search, setSearch] = useState('');

  // Not state: it can always be worked out from stocks and search.
  const text = search.trim().toLowerCase();
  const results = stocks.filter(
    (stock) => stock.symbol.toLowerCase().includes(text) || stock.name.toLowerCase().includes(text),
  );

  return (
    <section aria-labelledby="stocks-heading">
      <h2 id="stocks-heading" className="text-xl font-semibold">All stocks</h2>
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search stocks"
        placeholder="Search by name or symbol"
        className="mt-4 block w-full rounded-lg border border-slate-400 px-3 py-2.5 placeholder:text-slate-500 focus:outline-2 focus:outline-offset-1 focus:outline-emerald-700"
      />
      {results.length === 0 ? (
        <p role="status" className="py-6 text-slate-600 wrap-anywhere">No stocks match “{search.trim()}”.</p>
      ) : (
        <ul className="mt-2">
          {results.map((stock) => {
            const isWatched = watched.includes(stock.symbol);
            return (
              <StockRow
                key={stock.symbol}
                stock={stock}
                isWatched={isWatched}
                onToggleWatch={() => (isWatched ? onRemove : onAdd)(stock.symbol)}
                onBuy={() => onBuy(stock)}
                busy={saving.includes(stock.symbol)}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
