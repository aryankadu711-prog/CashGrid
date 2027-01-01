import { useState } from 'react';
import { Link } from 'react-router';
import { BestAndWorst } from '../components/BestAndWorst.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { OrderDialog } from '../components/OrderDialog.jsx';
import { OrderDone } from '../components/OrderDone.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { SectorSplit } from '../components/SectorSplit.jsx';
import { TradesInExcel } from '../components/TradesInExcel.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useOrderUpdates } from '../hooks/useOrderUpdates.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { formatChange, formatPaise, formatPercent } from '../lib/money.js';
import { describeSpread, summarise } from '../lib/portfolio.js';

const colorOf = (amount) => (amount > 0 ? 'text-up' : amount < 0 ? 'text-down' : 'text-muted');

function Gain({ amount, share }) {
  return (
    <span className={colorOf(amount)}>
      {formatChange(amount)} ({formatPercent(share)})
    </span>
  );
}

export function Portfolio() {
  usePageTitle('Portfolio');
  const { status, data, refresh, reload } = useApi('/holdings');
  useOrderUpdates(refresh);
  const [order, setOrder] = useState(null);
  const [done, setDone] = useState(null);

  const { withLivePrice } = usePrices();
  const holdings = (data?.holdings ?? []).map((holding) => withLivePrice(holding)); // at NSE prices
  const total = summarise(holdings);
  const { stocks } = total;
  const ownsStocks = status === 'ready' && stocks.length > 0;

  return (
    <>
      <PageTop>
        <OrderDone order={done} />
        <h1 className="text-5xl sm:text-6xl">Portfolio</h1>
        {ownsStocks && (
          <dl className="mt-6 flex flex-wrap items-end gap-x-12 gap-y-5 tabular-nums max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4">
            <div className="w-full max-sm:col-span-2">
              <dt className="text-sm text-muted">Value of your stocks</dt>
              <dd className="mt-1 font-serif text-5xl leading-none sm:text-6xl">{formatPaise(total.value)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Profit or loss</dt>
              <dd className="mt-1 font-serif text-2xl leading-none max-sm:text-xl sm:text-3xl">
                <Gain amount={total.profit} share={total.profitShare} />
              </dd>
            </div>
            <div className="max-sm:order-last max-sm:col-span-2">
              <dt className="text-sm text-muted">These stocks since yesterday</dt>
              <dd className="mt-1 font-serif text-2xl leading-none max-sm:text-xl sm:text-3xl">
                <Gain amount={total.sinceYesterday} share={total.sinceYesterdayShare} />
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Invested</dt>
              <dd className="mt-1 font-serif text-2xl leading-none max-sm:text-xl sm:text-3xl">{formatPaise(total.invested)}</dd>
            </div>
          </dl>
        )}
      </PageTop>

      {ownsStocks && (
        <div className="mx-auto mb-4 grid max-w-6xl gap-4 px-4 sm:px-8 md:grid-cols-2">
          <BestAndWorst stocks={stocks} />
          <SectorSplit stocks={stocks} />
          <p className="rounded-2xl bg-up-soft px-4 py-3 text-up sm:px-6 sm:py-4 md:col-span-2">{describeSpread(stocks)}</p>
        </div>
      )}

      <div className="mx-auto mb-4 max-w-6xl px-4 sm:px-8">
        <TradesInExcel />
      </div>

      <PageCard>
        <LoadStatus status={status} what="portfolio" onRetry={reload} />

        {status === 'ready' && stocks.length === 0 && (
          <p className="p-6 text-muted">
            You don’t own any stocks yet.{' '}
            <Link to="/markets" className="font-medium text-link underline">
              Find one to buy
            </Link>
          </p>
        )}

        {ownsStocks && (
          <>
            <h2 className="px-4 pt-5 font-medium sm:px-6">Stocks you own</h2>
            <ul className="px-4 sm:px-6">
              {stocks.map((stock) => (
                <li
                  key={stock.symbol}
                  className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-4 last:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <Link to={`/stocks/${encodeURIComponent(stock.symbol)}`} className="font-medium hover:underline">
                      {stock.symbol}
                    </Link>
                    <p className="text-sm text-muted tabular-nums">
                      {stock.quantity} at {formatPaise(stock.investedPaise / stock.quantity)} average
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-medium">{formatPaise(stock.value)}</p>
                    <p className="text-sm">
                      <Gain amount={stock.profit} share={stock.profitShare} />
                    </p>
                  </div>
                  <div className="flex w-full justify-end gap-2 sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setOrder({ stock, side: 'BUY' })}
                      aria-label={`Buy ${stock.symbol}`}
                      className="rounded-lg bg-action px-3.5 py-1.5 text-sm font-semibold text-action-ink hover:opacity-90"
                    >
                      Buy
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrder({ stock, side: 'SELL', owned: stock.quantity })}
                      aria-label={`Sell ${stock.symbol}`}
                      className="rounded-lg border border-down px-3.5 py-1.5 text-sm font-semibold text-down hover:bg-down-soft"
                    >
                      Sell
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </PageCard>

      {order && (
        <OrderDialog
          order={order}
          onClose={() => setOrder(null)}
          onDone={(finished) => {
            setDone(finished);
            window.scrollTo(0, 0);
            refresh();
          }}
        />
      )}
    </>
  );
}
