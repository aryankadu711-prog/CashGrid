import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

const PricesContext = createContext(null);

// Keeps one connection to the server open while the user is logged in,
// and shares the newest prices with every page.
export function PricesProvider({ children }) {
  const [connected, setConnected] = useState(false);
  const [prices, setPrices] = useState({}); // such as { TCS: { pricePaise, previousClosePaise } }

  useEffect(() => {
    const socket = io(); // connects to the address the page came from, and reconnects by itself
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('prices', (list) => {
      setPrices(Object.fromEntries(list.map(({ symbol, ...price }) => [symbol, price])));
    });
    return () => socket.close(); // runs after logging out
  }, []);

  // Swaps the price a page loaded with for the newest one.
  const withLivePrice = useCallback((stock) => ({ ...stock, ...prices[stock.symbol] }), [prices]);

  const value = useMemo(() => ({ connected, withLivePrice }), [connected, withLivePrice]);
  return <PricesContext value={value}>{children}</PricesContext>;
}

export function usePrices() {
  return use(PricesContext);
}
