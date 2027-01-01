import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/money.js';
import { toInput, toPaise } from '../lib/waitingOrders.js';
import { ExchangeSwitch } from './ExchangeSwitch.jsx';
import { PillButton } from './PillButton.jsx';
import { PriceField } from './PriceField.jsx';

// The ways to buy and sell. total says what the amount at the bottom means.
// steps are the quick choices for the price, as fractions.
const kinds = {
  BUY: [
    { kind: 'MARKET', name: 'Market', text: 'Buys now, at the price of this moment.', total: 'You pay about' },
    { kind: 'LIMIT', name: 'Limit', text: 'Waits, and buys when the price falls to yours.', total: 'You pay at most', steps: [-0.01, -0.02, -0.05] },
  ],
  SELL: [
    { kind: 'MARKET', name: 'Market', text: 'Sells now, at the price of this moment.', total: 'You receive about' },
    { kind: 'LIMIT', name: 'Limit', text: 'Waits, and sells when the price rises to yours.', total: 'You receive at least', steps: [0.01, 0.02, 0.05] },
    { kind: 'STOP', name: 'Stop-loss', text: 'Waits, and sells if the price falls to yours, so that you don’t lose more.', total: 'You receive about', steps: [-0.02, -0.05, -0.1] },
  ],
};

// What can happen by itself after buying.
const exits = [
  { name: 'stopPaise', label: 'Set a stop-loss', field: 'Sell if the price falls to', start: -0.05, steps: [-0.02, -0.05, -0.1] },
  { name: 'targetPaise', label: 'Set a target', field: 'Sell when the price rises to', start: 0.1, steps: [0.05, 0.1, 0.2] },
];

// The buy and sell window. order is { stock, side, owned }, where owned is only needed to sell.
export function OrderDialog({ order: { stock: chosenStock, side, owned }, onClose, onDone }) {
  const [exchange, setExchange] = useState(chosenStock.exchange);
  const stock = usePrices().withLivePrice({ ...chosenStock, exchange }); // keeps moving
  const { user, updateCash, sessionExpired } = useAuth();
  const dialog = useRef(null);
  const [quantity, setQuantity] = useState('1');
  const [kind, setKind] = useState('MARKET');
  const [price, setPrice] = useState(''); // what the user typed, in rupees
  const [exitPrices, setExitPrices] = useState({}); // such as { stopPaise: '2850.00' }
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
  const chosenKind = kinds[side].find((item) => item.kind === kind);
  const isWaiting = kind !== 'MARKET';
  const pricePaise = isWaiting ? toPaise(price) : stock.pricePaise;

  function chooseKind(item) {
    setKind(item.kind);
    setError('');
    if (item.steps) setPrice(toInput(Math.round(stock.pricePaise * (1 + item.steps[0]))));
  }

  function toggleExit({ name, start }) {
    setExitPrices(({ [name]: old, ...others }) =>
      old === undefined ? { ...others, [name]: toInput(Math.round((pricePaise ?? stock.pricePaise) * (1 + start))) } : others,
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isValid) {
      setError('Enter a whole number, 1 or more');
      return;
    }
    const exitPaise = Object.fromEntries(Object.entries(exitPrices).map(([name, text]) => [name, toPaise(text)]));
    if (!pricePaise || Object.values(exitPaise).includes(null)) {
      setError('Enter each price as a number, such as 2990.50');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const body = { symbol: stock.symbol, exchange, side, quantity: count, ...exitPaise };
      if (isWaiting) {
        const data = await api('/orders/waiting', { method: 'POST', body: { ...body, kind, pricePaise } });
        dialog.current.close();
        onDone(data.waiting);
      } else {
        const data = await api('/orders', { method: 'POST', body });
        updateCash(data.cashPaise);
        dialog.current.close();
        onDone(data.order);
      }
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
      aria-labelledby="order-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-card p-5 text-ink shadow-xl backdrop:bg-black/60 sm:p-6"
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

        <div role="group" aria-label="Order type" className="mt-5 flex gap-1.5">
          {kinds[side].map((item) => (
            <PillButton key={item.kind} pressed={kind === item.kind} onClick={() => chooseKind(item)}>
              {item.name}
            </PillButton>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{chosenKind.text}</p>

        {isWaiting && (
          <div className="mt-4">
            <PriceField
              id="price"
              label="Your price for one share"
              value={price}
              onChange={setPrice}
              basePaise={stock.pricePaise}
              steps={chosenKind.steps}
            />
            <p className="mt-2 text-sm text-muted">
              Your {side === 'BUY' ? 'cash' : 'shares'} can still be used while this waits. If you have too{' '}
              {side === 'BUY' ? 'little' : 'few'} by then, the order fails.
            </p>
          </div>
        )}

        {side === 'BUY' && (
          <div className="mt-5 divide-y divide-line border-y border-line">
            {exits.map((exit) => (
              <div key={exit.name} className="py-3">
                <label className="flex cursor-pointer items-center justify-between gap-4 font-medium">
                  {exit.label}
                  <input
                    type="checkbox"
                    checked={exitPrices[exit.name] !== undefined}
                    onChange={() => toggleExit(exit)}
                    className="size-5 accent-link"
                  />
                </label>
                {exitPrices[exit.name] !== undefined && (
                  <div className="mt-3">
                    <PriceField
                      id={exit.name}
                      label={exit.field}
                      value={exitPrices[exit.name]}
                      onChange={(text) => setExitPrices((old) => ({ ...old, [exit.name]: text }))}
                      basePaise={pricePaise ?? stock.pricePaise}
                      steps={exit.steps}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <p className={`flex justify-between gap-4 pt-4 ${side === 'SELL' ? 'mt-5 border-t border-line' : ''}`}>
          <span>{chosenKind.total}</span>
          <span className="font-semibold tabular-nums">
            {isValid && pricePaise ? formatPaise(count * pricePaise) : '–'}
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
              side === 'BUY' ? 'bg-action text-action-ink hover:opacity-90' : 'bg-down text-card hover:opacity-90'
            }`}
          >
            {busy ? 'Placing order…' : isWaiting ? 'Save order' : verb}
          </button>
        </div>
      </form>
    </dialog>
  );
}
