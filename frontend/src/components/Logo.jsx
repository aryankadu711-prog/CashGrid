import { Link } from 'react-router';

// White, because it always sits on the blue area.
export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 outline-offset-4 outline-white">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
        <rect width="32" height="32" rx="8" fill="#fff" />
        <g className="fill-brand">
          <rect x="7" y="7" width="8" height="8" rx="1.5" />
          <rect x="17" y="17" width="8" height="8" rx="1.5" />
          <rect x="7" y="17" width="8" height="8" rx="1.5" opacity=".5" />
          <rect x="17" y="7" width="8" height="8" rx="1.5" opacity=".5" />
        </g>
      </svg>
      <span className="text-lg font-semibold">CashGrid</span>
    </Link>
  );
}
