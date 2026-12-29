import { useState } from 'react';
import { AccountSummary } from '../components/AccountSummary.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { MarketGrid } from '../components/MarketGrid.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { StockList } from '../components/StockList.jsx';
import { Watchlist } from '../components/Watchlist.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useMarket } from '../hooks/useMarket.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const market = useMarket();
  const account = useApi('/holdings');
  const { withLivePrice } = usePrices();
  const [order, setOrder] = useState(null); // the order window that is open
  const [done, setDone] = useState(null); // the last finished order

  const stocks = market.stocks.map(withLivePrice);

  const holdings = (account.data?.holdings ?? []).map(withLivePrice);

  // The watchlist holds symbols, so look up the stock for each one.
  const watchedStocks = market.watched
    .map((symbol) => stocks.find((stock) => stock.symbol === symbol))
    .filter(Boolean);

  const buy = (stock) => setOrder({ stock, side: 'BUY' });

  return (
    <>
      <OrderDone order={done} />
      {market.error && (
        <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-red-800">
          {market.error}
        </p>
      )}

      <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">Hello, {user.name}</h1>
      <p className="mt-2 text-slate-600">Prices are simulated and are not real market prices.</p>

      <LoadStatus status={market.status} what="stocks" onRetry={market.reload} />

      {market.status === 'ready' && (
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
          <AccountSummary
            status={account.status}
            holdings={holdings}
            cashPaise={user.cashPaise}
            onRetry={account.reload}
          />
          <MarketGrid stocks={stocks} />
        </div>
      )}

      {market.status === 'ready' && (
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Watchlist stocks={watchedStocks} saving={market.saving} onRemove={market.unwatch} onBuy={buy} />
          <StockList
            stocks={stocks}
            watched={market.watched}
            saving={market.saving}
            onAdd={market.watch}
            onRemove={market.unwatch}
            onBuy={buy}
          />
        </div>
      )}

      {order && (
        <OrderDialog
          order={order}
          onClose={() => setOrder(null)}
          onDone={(finished) => {
            setDone(finished);
            window.scrollTo(0, 0);
            account.refresh(); // so the summary includes the new shares
          }}
        />
      )}
    </>
  );
}
