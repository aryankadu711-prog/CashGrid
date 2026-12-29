import { usePrices } from '../context/PricesContext.jsx';

export function LiveStatus() {
  const { connected } = usePrices();
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted">
      <span aria-hidden="true" className={`size-2 rounded-full ${connected ? 'bg-up' : 'bg-amber-500'}`} />
      {connected ? 'Prices are live' : 'Connecting to live prices…'}
    </p>
  );
}
