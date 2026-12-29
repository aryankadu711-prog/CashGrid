import { usePrices } from '../context/PricesContext.jsx';

export function LiveStatus() {
  const { connected } = usePrices();
  return (
    <p className="flex items-center gap-1.5 text-sm text-slate-600">
      <span aria-hidden="true" className={`size-2 rounded-full ${connected ? 'bg-emerald-600' : 'bg-amber-500'}`} />
      {connected ? 'Prices are live' : 'Connecting to live prices…'}
    </p>
  );
}
