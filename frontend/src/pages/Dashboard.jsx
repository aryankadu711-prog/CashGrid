import { useRef, useState } from 'react';
import { AccountSummary } from '../components/AccountSummary.jsx';
import { ExchangeBar } from '../components/ExchangeSwitch.jsx';
import { Greeting } from '../components/Greeting.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { StockPanel } from '../components/StockPanel.jsx';
import { StockPicker } from '../components/StockPicker.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useExchange } from '../hooks/useExchange.js';
import { useMarket } from '../hooks/useMarket.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const market = useMarket();
  const account = useApi('/holdings');
  const { withLivePrice } = usePrices();
  const [exchange, setExchange] = useExchange();
  const [symbol, setSymbol] = useState(null); // the stock the user chose
  const [order, setOrder] = useState(null); // the order window that is open
  const [done, setDone] = useState(null); // the last finished order
  const panel = useRef(null);

  const stocks = market.stocks.map((stock) => withLivePrice({ ...stock, exchange }));
  const holdings = (account.data?.holdings ?? []).map((holding) => withLivePrice(holding));

  // The watchlist holds symbols, so look up the stock for each one.
  const watchedStocks = market.watched
    .map((item) => stocks.find((stock) => stock.symbol === item))
    .filter(Boolean);

  // Until the user chooses a stock, show the first one.
  const chosen = stocks.find((stock) => stock.symbol === symbol) ?? watchedStocks[0] ?? stocks[0];
  const isWatched = market.watched.includes(chosen?.symbol);

  function choose(newSymbol) {
    setSymbol(newSymbol);
    // On small screens the chart is above the list, so go up to it.
    if (window.innerWidth < 1024) panel.current.scrollIntoView({ block: 'start' });
  }

  return (
    <>
      <PageTop>
        <OrderDone order={done} />
        <Greeting />
        <AccountSummary
          status={account.status}
          holdings={holdings}
          cashPaise={user.cashPaise}
          onRetry={account.reload}
        />
      </PageTop>

      <PageCard>
        <ExchangeBar exchange={exchange} onChange={setExchange} />
        {market.error && (
          <p role="alert" className="m-4 rounded-lg bg-down-soft px-4 py-3 text-down">
            {market.error}
          </p>
        )}
        <LoadStatus status={market.status} what="stocks" onRetry={market.reload} />

        {market.status === 'ready' && chosen && (
          <div className="grid grid-cols-1 lg:grid-cols-[22rem_1fr]">
            <div ref={panel} className="min-w-0 lg:order-last">
              {/* key makes React start fresh with each stock and exchange, so an old chart never shows. */}
              <StockPanel
                key={`${chosen.symbol} ${exchange}`}
                stock={chosen}
                isWatched={isWatched}
                busy={market.saving.includes(chosen.symbol)}
                onToggleWatch={() => (isWatched ? market.unwatch : market.watch)(chosen.symbol)}
                onBuy={() => setOrder({ stock: chosen, side: 'BUY' })}
              />
            </div>
            <div className="flex flex-col border-t border-line lg:h-[33rem] lg:border-t-0 lg:border-r">
              <StockPicker
                stocks={stocks}
                watchedStocks={watchedStocks}
                chosen={chosen.symbol}
                onChoose={choose}
              />
            </div>
          </div>
        )}
      </PageCard>

      {order && (
        <OrderDialog
          order={order}
          onClose={() => setOrder(null)}
          onDone={(finished) => {
            setDone(finished);
            window.scrollTo(0, 0);
            account.refresh(); // so the account value includes the new shares
          }}
        />
      )}
    </>
  );
}
