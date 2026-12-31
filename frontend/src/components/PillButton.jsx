// A round button that stays white while it is chosen.
export function PillButton({ pressed, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="rounded-full border border-line px-3 py-1 text-sm font-medium outline-offset-2 outline-link hover:bg-soft aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-action-ink"
    >
      {children}
    </button>
  );
}
