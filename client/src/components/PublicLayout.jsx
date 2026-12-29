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
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <SkipLink />
      <Header>
        {/* On phones these links are only at the bottom of the page. */}
        {pages.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className="hidden font-medium text-slate-600 hover:text-slate-950 aria-[current=page]:text-slate-950 sm:block"
          >
            {label}
          </NavLink>
        ))}
        <Link to={user ? '/dashboard' : '/login'} className="font-medium text-emerald-700 hover:text-emerald-900">
          {user ? 'Dashboard' : 'Log in'}
        </Link>
      </Header>

      <main id="content" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-20 border-t border-slate-200">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-x-10 gap-y-5 px-6 py-8 text-sm text-slate-600">
          <p className="max-w-md">
            CashGrid is a learning project. It is not a broker, prices are simulated and no real money is
            involved.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {pages.map(({ to, label }) => (
              <Link key={to} to={to} className="hover:text-slate-950 hover:underline">
                {label}
              </Link>
            ))}
            <a href={REPO_URL} className="hover:text-slate-950 hover:underline">
              Source code
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
