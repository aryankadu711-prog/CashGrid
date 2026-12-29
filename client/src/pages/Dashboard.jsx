import { useState } from 'react';
import { Header } from '../components/Header.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPaise } from '../lib/money.js';

export function Dashboard() {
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
      <main className="mx-auto max-w-5xl px-6 py-10">
        {error && (
          <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-red-800">
            {error}
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">Hello, {user.name}</h1>
        <dl className="mt-8 border-t border-slate-200 pt-6">
          <dt className="text-slate-600">Cash available</dt>
          <dd className="mt-1 text-4xl font-semibold tabular-nums">{formatPaise(user.cashPaise)}</dd>
        </dl>
        <p className="mt-6 max-w-md text-slate-600">
          This is virtual money. Your watchlist, orders and holdings will appear here once trading opens.
        </p>
      </main>
    </div>
  );
}
