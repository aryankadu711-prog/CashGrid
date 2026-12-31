import { Link } from 'react-router';

// The four squares. fill="currentColor" means they take the color of the text around them.
export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" fill="currentColor" className={className}>
      <rect width="8" height="8" rx="2.5" />
      <rect x="10" y="10" width="8" height="8" rx="2.5" />
      <rect y="10" width="8" height="8" rx="2.5" opacity=".45" />
      <rect x="10" width="8" height="8" rx="2.5" opacity=".45" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 outline-offset-4 outline-link">
      <LogoMark className="size-5" />
      <span className="font-serif text-2xl leading-none">CashGrid</span>
    </Link>
  );
}
