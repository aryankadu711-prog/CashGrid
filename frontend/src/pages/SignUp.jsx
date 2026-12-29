import { Link } from 'react-router';
import { AuthForm } from '../components/AuthForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const fields = [
  { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    hint: 'At least 8 characters',
  },
];

export function SignUp() {
  const { signUp } = useAuth();

  return (
    <AuthForm
      title="Create your account"
      fields={fields}
      submitLabel="Create account"
      busyLabel="Creating account…"
      onSubmit={signUp}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-emerald-700 underline">
            Log in
          </Link>
        </>
      }
    />
  );
}
