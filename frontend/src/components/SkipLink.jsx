// Hidden until focused. It lets people who use a keyboard jump past the menu.
export function SkipLink() {
  return (
    <a
      href="#content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:rounded-lg focus:bg-action focus:px-4 focus:py-2 focus:text-action-ink"
    >
      Skip to content
    </a>
  );
}
