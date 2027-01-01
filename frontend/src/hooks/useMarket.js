import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

// A hook is a function that holds state and can be used by any component.
// This one loads the stocks and the five watchlists, and changes the watchlists.
export function useMarket() {
  const { sessionExpired } = useAuth();
  const [status, setStatus] = useState('loading'); // 'loading', 'ready' or 'error'
  const [stocks, setStocks] = useState([]);
  const [lists, setLists] = useState([]); // such as [{ number: 1, name: 'Banks', symbols: ['SBIN'] }, …]
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      // Both requests run at the same time, which is faster than one after the other.
      const [market, watchlists] = await Promise.all([api('/stocks'), api('/watchlist')]);
      setStocks(market.stocks);
      setLists(watchlists.lists);
      setStatus('ready');
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else setStatus('error');
    }
  }, [sessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  // Changes one list on the screen, or 'all' of them. update gets the old list and gives the new parts.
  const updateList = (number, update) =>
    setLists((all) => all.map((list) => (number === 'all' || list.number === number ? { ...list, ...update(list) } : list)));

  async function change(number, symbol, method, update) {
    setError('');
    try {
      await api(`/watchlist/${number}/${encodeURIComponent(symbol)}`, { method });
      // Only after the server has saved it. Taking the symbol out first keeps a double click from adding it twice.
      updateList(number, ({ symbols }) => ({ symbols: update(symbols.filter((item) => item !== symbol)) }));
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else setError(`Could not update your watchlist. ${err.message}`);
    }
  }

  // The form shows the error itself, so this one throws it.
  async function rename(number, name) {
    try {
      await api(`/watchlist/${number}`, { method: 'PATCH', body: { name } });
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      throw err;
    }
    updateList(number, () => ({ name }));
  }

  return {
    status,
    stocks,
    lists,
    error,
    clearError: () => setError(''),
    reload: load,
    watch: (number, symbol) => change(number, symbol, 'PUT', (symbols) => [...symbols, symbol]),
    unwatch: (number, symbol) => change(number, symbol, 'DELETE', (symbols) => symbols),
    rename,
  };
}
