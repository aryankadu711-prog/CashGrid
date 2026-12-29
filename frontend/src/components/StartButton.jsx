import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

export function StartButton() {
  const { user } = useAuth();
  return (
    <Link
      to={user ? '/dashboard' : '/signup'}
      className="inline-block rounded-lg bg-emerald-700 px-5 py-3 font-medium text-white hover:bg-emerald-800"
    >
      {user ? 'Go to your dashboard' : 'Create an account'}
    </Link>
  );
}
