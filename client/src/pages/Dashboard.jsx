import { useState } from 'react';
import { Header } from '../components/Header.jsx';
import { StockList } from '../components/StockList.jsx';
import { Watchlist } from '../components/Watchlist.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useMarket } from '../hooks/useMarket.js';
import { formatPaise } from '../lib/money.js';

export function Dashboard() {
  const { user, logOut } = useAuth();
  const market = useMarket();
  const [logOutError, setLogOutError] = useState('');
  const error = logOutError || market.error;

  async function handleLogOut() {
    setLogOutError('');
    try {
      await logOut();
    } catch (err) {
      setLogOutError(err.message);
    }
  }

  // The watchlist holds symbols, so look up the stock for each one.
  const watchedStocks = market.watched
    .map((symbol) => market.stocks.find((stock) => stock.symbol === symbol))
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Header>
        <button type="button" onClick={handleLogOut} className="font-medium text-slate-700 hover:text-slate-950">
          Log out
        </button>
      </Header>

      <main className="mx-auto max-w-5xl px-6 pt-6 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">Hello, {user.name}</h1>
          <dl>
            <dt className="text-sm text-slate-600">Virtual cash available</dt>
            <dd className="text-2xl font-semibold tabular-nums">{formatPaise(user.cashPaise)}</dd>
          </dl>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-red-800">
            {error}
          </p>
        )}

        {market.status === 'loading' && (
          <p role="status" className="mt-8 text-slate-600">Loading stocks…</p>
        )}

        {market.status === 'error' && (
          <div role="alert" className="mt-8 text-slate-700">
            <p>We could not load the stocks.</p>
            <button type="button" onClick={market.reload} className="mt-3 font-medium text-emerald-700 underline">
              Try again
            </button>
          </div>
        )}

        {market.status === 'ready' && (
          <>
            <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-2">
              <Watchlist stocks={watchedStocks} saving={market.saving} onRemove={market.unwatch} />
              <StockList
                stocks={market.stocks}
                watched={market.watched}
                saving={market.saving}
                onAdd={market.watch}
                onRemove={market.unwatch}
              />
            </div>
            <p className="mt-10 text-sm text-slate-600">
              Prices are simulated and are not real market prices.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
