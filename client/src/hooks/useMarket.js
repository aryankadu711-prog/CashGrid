import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

// A hook is a function that holds state and can be used by any component.
// This one loads the stocks and the watchlist, and changes the watchlist.
export function useMarket() {
  const { sessionExpired } = useAuth();
  const [status, setStatus] = useState('loading'); // 'loading', 'ready' or 'error'
  const [stocks, setStocks] = useState([]);
  const [watched, setWatched] = useState([]); // symbols, in the order they were added
  const [saving, setSaving] = useState([]); // symbols waiting for the server
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      // Both requests run at the same time, which is faster than one after the other.
      const [market, watchlist] = await Promise.all([api('/stocks'), api('/watchlist')]);
      setStocks(market.stocks);
      setWatched(watchlist.symbols);
      setStatus('ready');
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else setStatus('error');
    }
  }, [sessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  async function change(symbol, method, update) {
    setError('');
    setSaving((list) => [...list, symbol]);
    try {
      await api(`/watchlist/${encodeURIComponent(symbol)}`, { method });
      setWatched(update); // only after the server has saved it
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else setError(`Could not update your watchlist. ${err.message}`);
    } finally {
      setSaving((list) => list.filter((item) => item !== symbol));
    }
  }

  return {
    status,
    stocks,
    watched,
    saving,
    error,
    reload: load,
    watch: (symbol) => change(symbol, 'PUT', (list) => [...list, symbol]),
    unwatch: (symbol) => change(symbol, 'DELETE', (list) => list.filter((item) => item !== symbol)),
  };
}
