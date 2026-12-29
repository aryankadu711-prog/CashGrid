import { Logo } from './Logo.jsx';

export function Header({ children }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-5">
      <Logo />
      <nav className="flex items-center gap-5">{children}</nav>
    </header>
  );
}
