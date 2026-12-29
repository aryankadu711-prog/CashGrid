import { Link } from 'react-router';
import { Header } from '../components/Header.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const button = 'inline-block rounded-lg bg-emerald-700 px-5 py-3 font-medium text-white hover:bg-emerald-800';

export function Home() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Header>
        {!user && (
          <Link to="/login" className="font-medium text-slate-700 hover:text-slate-950">
            Log in
          </Link>
        )}
      </Header>

      <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Learn to trade without risking real money
        </h1>
        <p className="mt-5 max-w-xl text-lg text-slate-600">
          Practise buying and selling stocks with ₹1,00,000 of virtual cash and simulated prices.
        </p>
        <div className="mt-9">
          {user ? (
            <Link to="/dashboard" className={button}>Go to your dashboard</Link>
          ) : (
            <Link to="/signup" className={button}>Create an account</Link>
          )}
        </div>
      </main>
    </div>
  );
}
