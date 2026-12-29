import { Link } from 'react-router';

export function Logo({ className = '' }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`}>
      <img src="/favicon.svg" alt="" className="size-7" />
      <span className="text-lg font-semibold">CashGrid</span>
    </Link>
  );
}
