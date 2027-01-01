import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { describeReached } from '../lib/alerts.js';
import { api } from '../lib/api.js';
import { describeResult } from '../lib/waitingOrders.js';
import { useAuth } from './AuthContext.jsx';

const PricesContext = createContext(null);

const MOST_MESSAGES = 3; // on the screen at once

// Keeps one connection to the server open while the user is logged in,
// and shares the newest prices with every page.
export function PricesProvider({ children }) {
  const { updateCash } = useAuth();
  const [connected, setConnected] = useState(false);
  const [prices, setPrices] = useState({}); // such as { TCS: { NSE: { pricePaise, … }, BSE: { … } } }
  const [messages, setMessages] = useState([]); // such as { id, title, text, isBad }
  const [closedCount, setClosedCount] = useState(0); // waiting orders that closed since the app opened
  const [reachedCount, setReachedCount] = useState(0); // alerts that went off since the app opened
  const [newAlerts, setNewAlerts] = useState(0); // alerts that went off and were not looked at yet

  const showMessage = useCallback((message) => setMessages((list) => [message, ...list].slice(0, MOST_MESSAGES)), []);
  const dismissMessage = useCallback((id) => setMessages((list) => list.filter((item) => item.id !== id)), []);
  const clearNewAlerts = useCallback(() => setNewAlerts(0), []);

  // Alerts can go off while the user is away, so ask once when the app opens.
  useEffect(() => {
    api('/alerts').then(
      ({ reached }) => setNewAlerts(reached.filter((alert) => !alert.seen).length),
      () => {}, // the bell just shows no number
    );
  }, []);

  useEffect(() => {
    const socket = io(); // connects to the address the page came from, and reconnects by itself
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('prices', (list) => {
      setPrices(Object.fromEntries(list.map((stock) => [stock.symbol, stock.prices])));
    });
    socket.on('orderClosed', ({ waiting, cashPaise }) => {
      if (cashPaise !== undefined) updateCash(cashPaise);
      const isBad = waiting.status === 'FAILED';
      const title = isBad ? 'Your order failed' : 'Your order went through';
      showMessage({ id: waiting.id, title, text: describeResult(waiting), isBad });
      setClosedCount((count) => count + 1);
    });
    socket.on('alertReached', ({ alert }) => {
      showMessage({ id: alert.id, title: 'Price alert', text: describeReached(alert) });
      setNewAlerts((count) => count + 1);
      setReachedCount((count) => count + 1);
    });
    return () => socket.close(); // runs after logging out
  }, [updateCash, showMessage]);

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
    () => ({
      connected, withLivePrice, messages, showMessage, dismissMessage, closedCount, reachedCount, newAlerts, clearNewAlerts,
    }),
    [connected, withLivePrice, messages, showMessage, dismissMessage, closedCount, reachedCount, newAlerts, clearNewAlerts],
  );
  return <PricesContext value={value}>{children}</PricesContext>;
}

export function usePrices() {
  return use(PricesContext);
}
