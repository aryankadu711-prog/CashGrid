import { Link } from 'react-router';

export function Header({ children }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-5">
      <Link to="/" className="flex items-center gap-2.5">
        <img src="/favicon.svg" alt="" className="size-7" />
        <span className="text-lg font-semibold">CashGrid</span>
      </Link>
      <nav className="flex items-center gap-5">{children}</nav>
    </header>
  );
}
