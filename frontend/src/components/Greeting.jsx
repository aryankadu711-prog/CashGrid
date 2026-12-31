import { useAuth } from '../context/AuthContext.jsx';

function greetingFor(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

// getHours() gives the hour on the user's own clock, from 0 to 23.
export function Greeting() {
  const { user } = useAuth();
  return (
    <div className="mb-7">
      <p>{greetingFor(new Date().getHours())},</p>
      <h1 className="text-5xl wrap-anywhere sm:text-6xl">{user.name}</h1>
    </div>
  );
}
