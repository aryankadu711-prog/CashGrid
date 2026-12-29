import { useState } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { PricesProvider } from '../context/PricesContext.jsx';
import { Header } from './Header.jsx';
import { LiveStatus } from './LiveStatus.jsx';
import { MainNav } from './MainNav.jsx';
import { SkipLink } from './SkipLink.jsx';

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
      {/* The padding on phones leaves room for the menu at the bottom. */}
      <div className="min-h-screen pb-20 sm:pb-6">
        <SkipLink />
        <Header>
          <MainNav />
          <button
            type="button"
            onClick={handleLogOut}
            className="ml-auto font-medium whitespace-nowrap text-white/85 outline-offset-4 outline-white hover:text-white sm:ml-0"
          >
            Log out
          </button>
        </Header>

        <main id="content">
          {error && (
            <p role="alert" className="bg-down-soft px-4 py-3 text-center text-down">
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
