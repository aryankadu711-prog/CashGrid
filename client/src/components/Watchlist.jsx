import { StockRow } from './StockRow.jsx';

export function Watchlist({ stocks, saving, onRemove }) {
  return (
    <section aria-labelledby="watchlist-heading">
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
