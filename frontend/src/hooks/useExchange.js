import { useSearchParams } from 'react-router';

// Keeps the chosen exchange in the address, such as /dashboard?exchange=BSE.
// So it survives a page refresh, and a link can open the right section.
export function useExchange() {
  const [params, setParams] = useSearchParams();
  const exchange = params.get('exchange') === 'BSE' ? 'BSE' : 'NSE';
  // replace: true means the Back button skips switches between NSE and BSE.
  const setExchange = (name) => setParams({ exchange: name }, { replace: true });
  return [exchange, setExchange];
}
