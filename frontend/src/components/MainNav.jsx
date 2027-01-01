import { NavLink } from 'react-router';

// To add a page to the menu, add a line here. icon is the path of a 24 by 24 drawing.
const pages = [
  { to: '/dashboard', label: 'Dashboard', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { to: '/compare', label: 'Compare', icon: 'M4 17l5-6 4 3 7-9M4 8l5 4 4-5 7 9' },
  { to: '/markets', label: 'Markets', icon: 'M6 3v4M4 7h4v8H4zM6 15v5M18 4v5M16 9h4v7h-4zM18 16v4M12 6v3M10 9h4v4h-4zM12 13v4' },
  { to: '/portfolio', label: 'Portfolio', icon: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16' },
  { to: '/analytics', label: 'Analytics', icon: 'M4 20h16M7 16v-5M12 16V5M17 16V9' },
  { to: '/orders', label: 'Orders', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
];

// On phones and tablets this is a bar at the bottom of the screen.
// On computers (lg:) it is a list in the sidebar.
export function MainNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:static lg:mt-8 lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent lg:pb-0"
    >
      {pages.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          className="group flex flex-1 flex-col items-center gap-1 py-2 text-[0.6875rem] sm:text-xs font-medium text-muted -outline-offset-2 outline-link hover:text-ink aria-[current=page]:text-ink lg:flex-none lg:flex-row lg:gap-3 lg:rounded-lg lg:px-3 lg:py-2.5 lg:text-base lg:hover:bg-soft lg:aria-[current=page]:bg-picked"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-5 group-aria-[current=page]:text-link"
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
