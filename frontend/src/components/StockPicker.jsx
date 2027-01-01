import { useState } from 'react';
import { formatPaise } from '../lib/money.js';
import { Change, changeOf } from './Change.jsx';
import { ListSwitch } from './ListSwitch.jsx';

const PHONE_ROWS = 8; // the same as in the class of the list below
const tabs = ['Watchlist', 'Rising', 'Falling', 'All'];

// Chooses which stocks to list. Searching always looks through all of them.
function pickStocks({ stocks, watchedStocks, tab, text }) {
  if (text) {
    return stocks.filter(
      (stock) => stock.symbol.toLowerCase().includes(text) || stock.name.toLowerCase().includes(text),
    );
  }
  if (tab === 'Watchlist') return watchedStocks;
  if (tab === 'Rising') {
    return stocks.filter((stock) => changeOf(stock) > 0).sort((a, b) => changeOf(b) - changeOf(a));
  }
  if (tab === 'Falling') {
    return stocks.filter((stock) => changeOf(stock) < 0).sort((a, b) => changeOf(a) - changeOf(b));
  }
  return stocks;
}

// The list on the left of the dashboard. Choosing a stock shows it in StockPanel.
// lists are the five watchlists, each with its stocks.
export function StockPicker({ stocks, lists, chosen, onChoose, onRename }) {
  // Start with the first watchlist that has something in it.
  const [firstUsed] = useState(() => lists.find((list) => list.stocks.length > 0));
  const [tab, setTab] = useState(firstUsed ? 'Watchlist' : 'All');
  const [number, setNumber] = useState(firstUsed?.number ?? 1); // the watchlist that is open
  const [search, setSearch] = useState('');
  const [showsAll, setShowsAll] = useState(false); // only matters on phones, where a long list makes a long page

  const text = search.trim().toLowerCase();
  const watchlist = lists.find((item) => item.number === number);
  const list = pickStocks({ stocks, watchedStocks: watchlist.stocks, tab, text });
  const isCut = !text && !showsAll && list.length > PHONE_ROWS;

  return (
    <section aria-label="Stocks" className="flex min-h-0 flex-col p-3 sm:p-4">
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search stocks"
        placeholder="Search all stocks"
        className="w-full rounded-lg bg-soft px-3 py-2.5 placeholder:text-muted focus:outline-2 focus:outline-link"
      />

      <div role="group" aria-label="Show" className="mt-3 mb-3 flex gap-1.5">
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={!text && tab === name}
            onClick={() => {
              setTab(name);
              setSearch('');
            }}
            className="rounded-full border border-line px-3 py-1 max-sm:flex-auto max-sm:px-2 text-sm font-medium outline-offset-2 outline-link hover:bg-soft aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-action-ink"
          >
            {name}
          </button>
        ))}
      </div>

      {!text && tab === 'Watchlist' && (
        <ListSwitch lists={lists} chosen={watchlist} onChoose={setNumber} onRename={onRename} />
      )}

      {list.length === 0 && (
        <p role="status" className="px-3 py-4 text-muted wrap-anywhere">
          {text
            ? `No stocks match “${search.trim()}”.`
            : tab === 'Watchlist'
              ? 'This list is empty. Open a stock from the All tab and press its star to add it here.'
              : `No stocks are ${tab.toLowerCase()} right now.`}
        </p>
      )}

      <ul className={`min-h-0 overflow-y-auto ${isCut ? 'max-sm:[&>li:nth-child(n+9)]:hidden' : ''}`}>
        {list.map((stock) => (
          <li key={stock.symbol}>
            <button
              type="button"
              onClick={() => onChoose(stock.symbol)}
              aria-current={stock.symbol === chosen}
              className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-left -outline-offset-2 outline-link hover:bg-soft aria-current:bg-picked"
            >
              <span className="min-w-0">
                <span className="block font-semibold">{stock.symbol}</span>
                <span className="block truncate text-sm text-muted">{stock.name}</span>
              </span>
              <span className="text-right tabular-nums">
                <span className="block font-medium">{formatPaise(stock.pricePaise)}</span>
                <span className="block text-sm">
                  <Change stock={stock} />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {isCut && (
        <button
          type="button"
          onClick={() => setShowsAll(true)}
          className="mt-1 rounded-xl py-3 font-medium text-link -outline-offset-2 outline-link hover:bg-soft sm:hidden"
        >
          Show all {list.length} stocks
        </button>
      )}
    </section>
  );
}
