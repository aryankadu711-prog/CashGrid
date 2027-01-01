import { useEffect } from 'react';
import { usePrices } from '../context/PricesContext.jsx';

// Loads a page's data again each time a waiting order goes through or fails.
// refresh comes from useApi.
export function useOrderUpdates(refresh) {
  const { closedCount } = usePrices();
  useEffect(() => {
    if (closedCount > 0) refresh();
  }, [closedCount, refresh]);
}
