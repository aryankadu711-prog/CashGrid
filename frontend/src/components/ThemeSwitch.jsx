import { useTheme } from '../context/ThemeContext.jsx';

const sun = 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5';
const moon = 'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z';

export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggleTheme}
      className="flex gap-0.5 rounded-full border border-line bg-soft p-0.5 outline-offset-2 outline-link"
    >
      <Side icon={sun} on={!isDark} />
      <Side icon={moon} on={isDark} />
    </button>
  );
}

function Side({ icon, on }) {
  return (
    <span className={`grid h-7 w-8 place-items-center rounded-full ${on ? 'bg-action text-action-ink' : 'text-muted'}`}>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
    </span>
  );
}
