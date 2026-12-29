import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { Header } from './Header.jsx';
import { SkipLink } from './SkipLink.jsx';

export const REPO_URL = 'https://github.com/aryankadu711-prog/CashGrid';

const pages = [
  { to: '/about', label: 'About' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/support', label: 'Support' },
];

// The frame around every page that anyone can open.
export function PublicLayout() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <Header>
        <nav aria-label="Main" className="ml-auto flex items-center gap-x-7">
          {/* On phones these links are only at the bottom of the page. */}
          {pages.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className="hidden font-medium text-white/85 outline-offset-4 outline-white hover:text-white aria-[current=page]:text-white aria-[current=page]:underline aria-[current=page]:underline-offset-8 sm:block"
            >
              {label}
            </NavLink>
          ))}
          <Link to={user ? '/dashboard' : '/login'} className="font-semibold outline-offset-4 outline-white hover:underline">
            {user ? 'Dashboard' : 'Log in'}
          </Link>
        </nav>
      </Header>

      <main id="content" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-5 px-4 sm:px-8 py-8 text-sm text-muted">
          <p className="max-w-md">
            CashGrid is a learning project. It is not a broker, prices are simulated and no real money is
            involved.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {pages.map(({ to, label }) => (
              <Link key={to} to={to} className="hover:text-ink hover:underline">
                {label}
              </Link>
            ))}
            <a href={REPO_URL} className="hover:text-ink hover:underline">
              Source code
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
