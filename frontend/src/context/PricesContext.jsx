import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';

const PricesContext = createContext(null);

const MOST_MESSAGES = 3; // on the screen at once

// Keeps one connection to the server open while the user is logged in,
// and shares the newest prices with every page.
export function PricesProvider({ children }) {
  const { updateCash } = useAuth();
  const [connected, setConnected] = useState(false);
  const [prices, setPrices] = useState({}); // such as { TCS: { NSE: { pricePaise, … }, BSE: { … } } }
  const [messages, setMessages] = useState([]); // waiting orders that just went through or failed
  const [closedCount, setClosedCount] = useState(0); // how many of those since the app opened

  useEffect(() => {
    const socket = io(); // connects to the address the page came from, and reconnects by itself
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('prices', (list) => {
      setPrices(Object.fromEntries(list.map((stock) => [stock.symbol, stock.prices])));
    });
    socket.on('orderClosed', ({ waiting, cashPaise }) => {
      if (cashPaise !== undefined) updateCash(cashPaise);
      setMessages((list) => [waiting, ...list].slice(0, MOST_MESSAGES));
      setClosedCount((count) => count + 1);
    });
    return () => socket.close(); // runs after logging out
  }, [updateCash]);

  const dismissMessage = useCallback((id) => setMessages((list) => list.filter((item) => item.id !== id)), []);

  // Adds pricePaise and previousClosePaise to a stock: the newest ones, on the stock's
  // exchange. Without an exchange it uses NSE.
  const withLivePrice = useCallback(
    (stock) => {
      const { exchange = 'NSE' } = stock;
      const newest = prices[stock.symbol] ?? stock.prices;
      return { ...stock, exchange, ...newest[exchange] };
    },
    [prices],
  );

  const value = useMemo(
    () => ({ connected, withLivePrice, messages, dismissMessage, closedCount }),
    [connected, withLivePrice, messages, dismissMessage, closedCount],
  );
  return <PricesContext value={value}>{children}</PricesContext>;
}

export function usePrices() {
  return use(PricesContext);
}
