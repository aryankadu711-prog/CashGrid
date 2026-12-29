import { Logo } from './Logo.jsx';
import { ThemeSwitch } from './ThemeSwitch.jsx';

// The blue bar at the top of every page. children are the links, which differ per layout.
export function Header({ children }) {
  return (
    <header className="bg-brand text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-x-5 px-4 py-4 sm:gap-x-7 sm:px-8">
        <Logo />
        {children}
        <ThemeSwitch />
      </div>
    </header>
  );
}
