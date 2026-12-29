import { StockRow } from './StockRow.jsx';

export function Watchlist({ stocks, saving, onRemove, onBuy }) {
  return (
    // On wide screens the watchlist stays in view while the long stock list scrolls.
    <section
      aria-labelledby="watchlist-heading"
      className="rounded-xl bg-white shadow-sm xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:self-start xl:overflow-y-auto"
    >
      <h2 id="watchlist-heading" className="px-4 pt-5 text-xl font-semibold sm:px-5">Watchlist</h2>
      {stocks.length === 0 ? (
        <p className="px-4 pt-2 pb-6 text-slate-600 sm:px-5">Select the star next to a stock to follow its price here.</p>
      ) : (
        <ul className="mt-2 pb-2">
          {stocks.map((stock) => (
            <StockRow
              key={stock.symbol}
              stock={stock}
              isWatched
              onToggleWatch={() => onRemove(stock.symbol)}
              onBuy={() => onBuy(stock)}
              busy={saving.includes(stock.symbol)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
