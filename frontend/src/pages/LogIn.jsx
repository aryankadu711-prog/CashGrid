import { Link } from 'react-router';
import { AuthForm } from '../components/AuthForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const fields = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
];

export function LogIn() {
  const { logIn } = useAuth();

  return (
    <AuthForm
      title="Log in"
      fields={fields}
      submitLabel="Log in"
      busyLabel="Logging in…"
      onSubmit={logIn}
      footer={
        <>
          New to CashGrid?{' '}
          <Link to="/signup" className="font-medium text-emerald-700 underline">
            Create an account
          </Link>
        </>
      }
    />
  );
}
