import { StockRow } from './StockRow.jsx';

export function Watchlist({ stocks, saving, onRemove }) {
  return (
    // On wide screens the watchlist stays in view while the long stock list scrolls.
    <section
      aria-labelledby="watchlist-heading"
      className="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto"
    >
      <h2 id="watchlist-heading" className="text-xl font-semibold">Watchlist</h2>
      {stocks.length === 0 ? (
        <p className="mt-3 text-slate-600">Add stocks from the list to follow their prices here.</p>
      ) : (
        <ul className="mt-2">
          {stocks.map((stock) => (
            <StockRow
              key={stock.symbol}
              stock={stock}
              action="Remove"
              onAction={() => onRemove(stock.symbol)}
              busy={saving.includes(stock.symbol)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
