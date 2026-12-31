import { Logo } from './Logo.jsx';
import { ThemeSwitch } from './ThemeSwitch.jsx';

// The bar at the top of the public pages. children are the links.
export function Header({ children }) {
  return (
    <header>
      <div className="mx-auto flex max-w-6xl items-center gap-x-5 px-4 py-5 sm:gap-x-7 sm:px-8">
        <Logo />
        {children}
        <ThemeSwitch />
      </div>
    </header>
  );
}
