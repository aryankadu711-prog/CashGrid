import { NavLink } from 'react-router';
import { Logo } from './Logo.jsx';

// To add a page to the menu, add a line here. icon is the path of a 24 by 24 drawing.
const pages = [
  { to: '/dashboard', label: 'Dashboard', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { to: '/holdings', label: 'Holdings', icon: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16' },
  { to: '/orders', label: 'Orders', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
];

// The menu. It is a bar at the bottom on phones, and a column on the left on wide screens (lg:).
export function Sidebar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 bg-brand-950 pb-[env(safe-area-inset-bottom)] text-white lg:top-0 lg:right-auto lg:w-56 lg:px-3 lg:py-5">
      <Logo className="mb-8 hidden px-3 lg:flex" />
      <nav aria-label="Main" className="flex lg:flex-col lg:gap-1">
        {pages.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium text-brand-200 -outline-offset-2 outline-mint hover:text-white aria-[current=page]:text-white lg:flex-none lg:flex-row lg:gap-3 lg:rounded-lg lg:px-3 lg:text-base lg:hover:bg-brand-900 lg:aria-[current=page]:bg-brand-800"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            >
              <path d={icon} />
            </svg>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
