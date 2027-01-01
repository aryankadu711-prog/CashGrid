import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { describeAlert } from '../lib/alerts.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/money.js';
import { toInput, toPaise } from '../lib/waitingOrders.js';
import { BellIcon } from './BellIcon.jsx';
import { PriceField } from './PriceField.jsx';
import { ProBadge } from './ProBadge.jsx';

// The bell next to a stock. stock needs its live price and exchange.
export function AlertButton({ stock }) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Set a price alert for ${stock.symbol}`}
        title="Set a price alert"
        className="relative grid place-items-center rounded-lg border border-line px-2.5 text-link outline-link hover:bg-soft"
      >
        <BellIcon />
        {!user.isPro && <ProBadge className="absolute -top-2.5 -right-2.5 px-1.5! py-0! text-[0.625rem]!" />}
      </button>
      {isOpen && user.isPro && <AlertDialog stock={stock} onClose={() => setIsOpen(false)} />}
      {isOpen && !user.isPro && <ProDialog stock={stock} onClose={() => setIsOpen(false)} />}
    </>
  );
}

// What the bell shows on the free plan.
function ProDialog({ stock, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="alert-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-card p-5 text-ink shadow-xl backdrop:bg-black/60 sm:p-6"
    >
      <h2 id="alert-title" className="flex flex-wrap items-center gap-3 text-xl font-semibold">
        Never miss a price <ProBadge />
      </h2>
      <p className="mt-3 text-muted">
        With CashGrid Pro, choose a price for {stock.symbol} and get a message the moment it gets there. The first 7 days are free.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={() => dialog.current.close()} className="rounded-lg border border-line px-4 py-2.5 font-medium hover:bg-soft">
          Not now
        </button>
        <Link to="/pro" className="rounded-lg bg-action px-5 py-2.5 font-semibold text-action-ink hover:opacity-90">
          See CashGrid Pro
        </Link>
      </div>
    </dialog>
  );
}

function AlertDialog({ stock, onClose }) {
  const { sessionExpired } = useAuth();
  const { showMessage } = usePrices();
  const dialog = useRef(null);
  const [price, setPrice] = useState(() => toInput(Math.round(stock.pricePaise * 1.02)));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  const pricePaise = toPaise(price);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!pricePaise) {
      setError('Enter the price as a number, such as 2990.50');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const body = { symbol: stock.symbol, exchange: stock.exchange, pricePaise };
      const { alert } = await api('/alerts', { method: 'POST', body });
      dialog.current.close();
      showMessage({ id: `saved-${alert.id}`, title: 'Alert saved', text: `You get a message when ${describeAlert(alert)}.` });
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(Object.values(err.fields)[0] ?? err.message);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(event) => busy && event.preventDefault()}
      aria-labelledby="alert-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-card p-5 text-ink shadow-xl backdrop:bg-black/60 sm:p-6"
    >
      <form onSubmit={handleSubmit} noValidate>
        <h2 id="alert-title" className="text-xl font-semibold">Price alert for {stock.symbol}</h2>
        <p className="mt-1 text-muted">
          Now {formatPaise(stock.pricePaise)} on {stock.exchange}
        </p>
        <div className="mt-5">
          <PriceField
            id="alert-price"
            label="Tell me when the price gets to"
            value={price}
            onChange={setPrice}
            basePaise={stock.pricePaise}
            steps={[-0.05, -0.02, 0.02, 0.05]}
          />
        </div>
        <p className="mt-3 text-sm text-muted">An alert only sends you a message. It doesn’t buy or sell.</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-down-soft px-4 py-3 text-down">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => dialog.current.close()}
            className="rounded-lg border border-line px-4 py-2.5 font-medium hover:bg-soft disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-action px-5 py-2.5 font-semibold text-action-ink hover:opacity-90 disabled:opacity-60"
          >
            {busy ? 'Saving…' : 'Save alert'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
