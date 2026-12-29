import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

// Loads data from the backend when a page opens.
// Example: const { status, data, reload } = useApi('/orders');
export function useApi(path) {
  const { sessionExpired } = useAuth();
  const [status, setStatus] = useState('loading'); // 'loading', 'ready' or 'error'
  const [data, setData] = useState(null);

  // Keeps the old data on the screen while the new data loads.
  const refresh = useCallback(async () => {
    try {
      setData(await api(path));
      setStatus('ready');
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else setStatus('error');
    }
  }, [path, sessionExpired]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function reload() {
    setStatus('loading');
    refresh();
  }

  return { status, data, refresh, reload };
}
