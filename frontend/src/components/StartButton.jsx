import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

export function StartButton() {
  const { user } = useAuth();
  return (
    <Link
      to={user ? '/dashboard' : '/signup'}
      className="inline-block rounded-lg bg-action px-6 py-3.5 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90"
    >
      {user ? 'Go to your dashboard' : 'Create an account'}
    </Link>
  );
}
