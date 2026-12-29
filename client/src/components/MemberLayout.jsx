import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPaise } from '../lib/money.js';
import { Header } from './Header.jsx';

const pages = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/holdings', label: 'Holdings' },
  { to: '/orders', label: 'Orders' },
];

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
    <div className="min-h-screen bg-white text-slate-900">
      <Header>
        <button type="button" onClick={handleLogOut} className="font-medium text-slate-700 hover:text-slate-950">
          Log out
        </button>
      </Header>

      <div className="border-b border-slate-200">
        <div className="mx-auto flex max-w-5xl flex-wrap-reverse items-end justify-between gap-x-10 gap-y-3 px-6">
          <nav aria-label="Main" className="flex gap-6">
            {pages.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className="border-b-2 border-transparent py-3 font-medium text-slate-600 hover:text-slate-950 aria-[current=page]:border-emerald-700 aria-[current=page]:text-slate-950"
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <dl className="flex items-baseline gap-2 py-3">
            <dt className="text-sm text-slate-600">Virtual cash</dt>
            <dd className="font-semibold tabular-nums">{formatPaise(user.cashPaise)}</dd>
          </dl>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-6 pt-8 pb-16">
        {error && (
          <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-red-800">
            {error}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
