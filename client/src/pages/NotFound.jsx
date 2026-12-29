import { Link } from 'react-router';
import { Header } from '../components/Header.jsx';

export function NotFound() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Header />
      <main className="mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
        <Link to="/" className="mt-4 inline-block font-medium text-emerald-700 underline">
          Go to the home page
        </Link>
      </main>
    </div>
  );
}
