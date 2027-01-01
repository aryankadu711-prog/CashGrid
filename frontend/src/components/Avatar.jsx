// A circle with the first letters of the user's first and last name, such as AK.
export function Avatar({ name, className = '' }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ''].map((word) => [...word][0] ?? '').join('');

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-linear-to-br from-glow to-up-soft font-semibold text-ink uppercase ${className}`}
    >
      {initials}
    </span>
  );
}
