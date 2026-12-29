import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/money.js';
import { ExchangeSwitch } from './ExchangeSwitch.jsx';

// The buy and sell window. order is { stock, side, owned }, where owned is only needed to sell.
export function OrderDialog({ order: { stock: chosenStock, side, owned }, onClose, onDone }) {
  const [exchange, setExchange] = useState(chosenStock.exchange);
  const stock = usePrices().withLivePrice({ ...chosenStock, exchange }); // keeps moving
  const { user, updateCash, sessionExpired } = useAuth();
  const dialog = useRef(null);
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // showModal makes the browser keep the keyboard inside the window and close it on Escape.
  // Closing it with close() runs onClose, and puts the keyboard back where it was.
  useEffect(() => {
    dialog.current.showModal();
  }, []);

  const verb = side === 'BUY' ? 'Buy' : 'Sell';
  const count = Number(quantity);
  const isValid = Number.isInteger(count) && count > 0;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isValid) {
      setError('Enter a whole number, 1 or more');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const data = await api('/orders', {
        method: 'POST',
        body: { symbol: stock.symbol, exchange, side, quantity: count },
      });
      updateCash(data.cashPaise);
      dialog.current.close();
      onDone(data.order);
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.fields.quantity ?? err.message);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(event) => busy && event.preventDefault()}
      aria-labelledby="order-title"
      className="m-auto w-full max-w-sm rounded-xl bg-card p-6 text-ink shadow-xl backdrop:bg-black/60"
    >
      <form onSubmit={handleSubmit} noValidate>
        <h2 id="order-title" className="text-xl font-semibold">
          {verb} {stock.symbol}
        </h2>
        <p className="mt-1 text-muted">
          {stock.name}, {formatPaise(stock.pricePaise)} each
        </p>

        <div className="mt-4">
          <ExchangeSwitch exchange={exchange} onChange={setExchange} />
        </div>

        <label htmlFor="quantity" className="mt-5 block font-medium">
          Number of shares
        </label>
        <input
          id="quantity"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          max={side === 'SELL' ? owned : undefined}
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          aria-describedby="quantity-note"
          autoFocus
          className="mt-1.5 block w-full rounded-lg border border-field px-3 py-2.5 tabular-nums focus:outline-2 focus:outline-offset-1 focus:outline-link"
        />
        <p id="quantity-note" className="mt-1.5 text-sm text-muted">
          {side === 'BUY' ? `Cash available: ${formatPaise(user.cashPaise)}` : `You own ${owned}`}
        </p>

        <p className="mt-5 flex justify-between gap-4 border-t border-line pt-4">
          <span>{side === 'BUY' ? 'You pay about' : 'You receive about'}</span>
          <span className="font-semibold tabular-nums">
            {isValid ? formatPaise(count * stock.pricePaise) : '–'}
          </span>
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-down-soft px-4 py-3 text-down">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => dialog.current.close()}
            disabled={busy}
            className="rounded-lg border border-line px-4 py-2.5 font-medium hover:bg-soft disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`rounded-lg px-5 py-2.5 font-semibold disabled:opacity-60 ${
              side === 'BUY' ? 'bg-action text-action-ink hover:brightness-95' : 'bg-down text-card hover:opacity-90'
            }`}
          >
            {busy ? 'Placing order…' : verb}
          </button>
        </div>
      </form>
    </dialog>
  );
}
