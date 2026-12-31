import { useState } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { PricesProvider } from '../context/PricesContext.jsx';
import { LiveStatus } from './LiveStatus.jsx';
import { Logo } from './Logo.jsx';
import { MainNav } from './MainNav.jsx';
import { SkipLink } from './SkipLink.jsx';
import { ThemeSwitch } from './ThemeSwitch.jsx';

// The frame around every logged-in page. <Outlet /> is where the page appears.
export function MemberLayout() {
  const { logOut } = useAuth();
  const [error, setError] = useState('');

  async function handleLogOut() {
    setError('');
    try {
      await logOut();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <PricesProvider>
      {/* On phones, pb-20 leaves room for the menu at the bottom.
          On computers, lg:pl-60 leaves room for the sidebar, which is lg:w-60 wide. */}
      <div className="min-h-screen pb-20 lg:pb-6 lg:pl-60">
        <SkipLink />

        {/* One header with two shapes: a bar at the top on phones, a sidebar on computers. */}
        <header className="flex items-center gap-5 px-4 pt-5 sm:px-8 lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col lg:items-stretch lg:gap-0 lg:border-r lg:border-line lg:px-4 lg:py-7">
          <div className="lg:px-3">
            <Logo />
          </div>
          <MainNav />
          {/* An auto margin takes up the free space, so it pushes these two to the end. */}
          <div className="ml-auto flex items-center gap-5 lg:mt-auto lg:ml-0 lg:justify-between lg:px-3">
            <button
              type="button"
              onClick={handleLogOut}
              className="font-medium whitespace-nowrap text-muted outline-offset-4 outline-link hover:text-ink"
            >
              Log out
            </button>
            <ThemeSwitch />
          </div>
        </header>

        <main id="content">
          {error && (
            <p role="alert" className="mt-4 bg-down-soft px-4 py-3 text-center text-down">
              {error}
            </p>
          )}
          <Outlet />
        </main>

        <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-5 text-sm text-muted sm:px-8">
          <p>Prices are simulated and are not real market prices.</p>
          <LiveStatus />
        </footer>
      </div>
    </PricesProvider>
  );
}
