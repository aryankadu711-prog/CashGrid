import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

export function StartButton() {
  const { user } = useAuth();
  return (
    <Link
      to={user ? '/dashboard' : '/signup'}
      className="inline-block rounded-lg bg-action px-5 py-3 font-semibold text-action-ink outline-offset-2 outline-white hover:brightness-95"
    >
      {user ? 'Go to your dashboard' : 'Create an account'}
    </Link>
  );
}
