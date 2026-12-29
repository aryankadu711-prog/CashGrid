import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

const PricesContext = createContext(null);

// Keeps one connection to the server open while the user is logged in,
// and shares the newest prices with every page.
export function PricesProvider({ children }) {
  const [connected, setConnected] = useState(false);
  const [prices, setPrices] = useState({}); // such as { TCS: { NSE: { pricePaise, … }, BSE: { … } } }

  useEffect(() => {
    const socket = io(); // connects to the address the page came from, and reconnects by itself
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('prices', (list) => {
      setPrices(Object.fromEntries(list.map((stock) => [stock.symbol, stock.prices])));
    });
    return () => socket.close(); // runs after logging out
  }, []);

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

  const value = useMemo(() => ({ connected, withLivePrice }), [connected, withLivePrice]);
  return <PricesContext value={value}>{children}</PricesContext>;
}

export function usePrices() {
  return use(PricesContext);
}
