import { useState } from 'react';
import { Link } from 'react-router';
import { ExchangeSwitch } from '../components/ExchangeSwitch.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageTop } from '../components/Page.jsx';
import { StockCard } from '../components/StockCard.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useExchange } from '../hooks/useExchange.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export function Markets() {
  usePageTitle('Markets');
  const [exchange, setExchange] = useExchange();
  const [sector, setSector] = useState('All');
  const { status, data, reload } = useApi('/stocks');
  const { data: history } = useApi(`/stocks/trends?exchange=${exchange}`);
  const { withLivePrice } = usePrices();

  const stocks = (data?.stocks ?? []).map((stock) => withLivePrice({ ...stock, exchange }));
  // A Set keeps each sector once, however many stocks are in it.
  const sectors = ['All', ...[...new Set(stocks.map((stock) => stock.sector))].sort()];
  const shown = sector === 'All' ? stocks : stocks.filter((stock) => stock.sector === sector);

  // After a switch between NSE and BSE, wait for the prices of the new exchange.
  // Without them the cards still work, only without a chart.
  const trends = history?.exchange === exchange ? history.trends : {};

  return (
    <>
      <PageTop>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <h1 className="text-5xl sm:text-6xl">Markets</h1>
            <p className="mt-2 text-muted max-sm:hidden">Colours show the change since yesterday. Lines show the latest prices.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link to={`/compare?exchange=${exchange}`} className="font-medium text-link underline outline-link max-sm:hidden">
              Compare stocks
            </Link>
            <ExchangeSwitch exchange={exchange} onChange={setExchange} />
          </div>
        </div>
      </PageTop>

      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <LoadStatus status={status} what="stocks" onRetry={reload} />

        {status === 'ready' && (
          <>
            {/* On phones the buttons don't all fit, so this row scrolls sideways. */}
            <div role="group" aria-label="Sector" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {sectors.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={sector === name}
                  onClick={() => setSector(name)}
                  className="rounded-full border border-line px-4 py-1.5 font-medium outline-offset-2 outline-link hover:bg-soft aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-action-ink"
                >
                  {name}
                </button>
              ))}
            </div>

            <ul aria-label="Stocks" className="mt-5 grid grid-cols-2 gap-3 max-sm:grid-cols-1 max-sm:gap-0 max-sm:divide-y max-sm:divide-line max-sm:overflow-hidden max-sm:rounded-2xl max-sm:border max-sm:border-line max-sm:bg-card sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {shown.map((stock) => (
                <li key={stock.symbol} className="min-w-0">
                  <StockCard stock={stock} trend={trends[stock.symbol] ?? []} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
