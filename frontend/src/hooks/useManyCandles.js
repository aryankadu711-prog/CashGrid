import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

// Loads the daily prices of several stocks at the same time.
// stocks is null until all of them are there: [{ symbol, candles }, …].
export function useManyCandles(symbols, exchange) {
  const { sessionExpired } = useAuth();
  const [loaded, setLoaded] = useState({}); // such as { 'NSE/TCS': [candles], … }, so nothing loads twice
  const [failed, setFailed] = useState(false);
  const key = (symbol) => `${exchange}/${symbol}`;
  const missing = symbols.filter((symbol) => !loaded[key(symbol)]).join(',');

  const load = useCallback(async () => {
    setFailed(false);
    if (!missing) return;
    try {
      const answers = await Promise.all(
        missing.split(',').map((symbol) => api(`/stocks/${encodeURIComponent(symbol)}/candles?exchange=${exchange}`)),
      );
      const news = answers.map(({ stock, candles }) => [`${exchange}/${stock.symbol}`, candles]);
      setLoaded((old) => ({ ...old, ...Object.fromEntries(news) }));
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else setFailed(true);
    }
  }, [missing, exchange, sessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    status: failed ? 'error' : missing ? 'loading' : 'ready',
    stocks: missing ? null : symbols.map((symbol) => ({ symbol, candles: loaded[key(symbol)] })),
    reload: load,
  };
}
