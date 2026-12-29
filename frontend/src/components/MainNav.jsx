import { NavLink } from 'react-router';

// To add a page to the menu, add a line here. icon is the path of a 24 by 24 drawing.
const pages = [
  { to: '/dashboard', label: 'Dashboard', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { to: '/holdings', label: 'Holdings', icon: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16' },
  { to: '/orders', label: 'Orders', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
];

// On phones this is a bar at the bottom of the screen. On wider screens (sm:) it is part of
// the blue header.
export function MainNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] sm:static sm:mr-auto sm:ml-3 sm:gap-7 sm:border-0 sm:bg-transparent sm:pb-0"
    >
      {pages.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          className="flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium text-muted aria-[current=page]:text-link sm:flex-none sm:border-b-3 sm:border-transparent sm:py-1 sm:text-base sm:text-white/85 sm:outline-white sm:hover:text-white sm:aria-[current=page]:border-action sm:aria-[current=page]:text-white"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-5 sm:hidden"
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
  );
}
