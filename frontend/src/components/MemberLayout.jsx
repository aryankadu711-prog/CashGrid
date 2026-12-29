import { useState } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { PricesProvider } from '../context/PricesContext.jsx';
import { formatPaise } from '../lib/money.js';
import { SkipLink } from './SkipLink.jsx';
import { LiveStatus } from './LiveStatus.jsx';
import { Logo } from './Logo.jsx';
import { Sidebar } from './Sidebar.jsx';

// The frame around every logged-in page. <Outlet /> is where the page appears.
export function MemberLayout() {
  const { user, logOut } = useAuth();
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
      {/* The padding leaves room for the menu: at the bottom on phones, on the left on wide screens. */}
      <div className="min-h-screen bg-canvas pb-20 text-slate-900 lg:pb-0 lg:pl-56">
        <SkipLink />
        <Sidebar />

        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-8 lg:min-h-16">
            <Logo className="lg:hidden" />
            <button
              type="button"
              onClick={handleLogOut}
              className="ml-auto font-medium text-slate-700 hover:text-slate-950 sm:order-last sm:ml-0"
            >
              Log out
            </button>
            <div className="flex w-full items-center justify-between gap-x-6 sm:ml-auto sm:w-auto">
              <LiveStatus />
              <dl className="flex items-baseline gap-2">
                <dt className="text-sm text-slate-600">Virtual cash</dt>
                <dd className="font-semibold tabular-nums">{formatPaise(user.cashPaise)}</dd>
              </dl>
            </div>
          </div>
        </header>

        <main id="content" className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:pb-16">
          {error && (
            <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-red-800">
              {error}
            </p>
          )}
          <Outlet />
        </main>
      </div>
    </PricesProvider>
  );
}
