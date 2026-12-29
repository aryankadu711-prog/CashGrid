// Hidden until focused. It lets people who use a keyboard jump past the menu.
export function SkipLink() {
  return (
    <a
      href="#content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:rounded-lg focus:bg-emerald-700 focus:px-4 focus:py-2 focus:text-white"
    >
      Skip to content
    </a>
  );
}
