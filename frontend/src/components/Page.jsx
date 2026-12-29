// The two parts of most pages: a title on blue, and a card that overlaps the blue.

export function PageTop({ children }) {
  return (
    <div className="bg-brand text-white">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-8">{children}</div>
    </div>
  );
}

export function PageCard({ children, className = '' }) {
  return (
    <div className="mx-auto -mt-20 max-w-6xl px-4 sm:px-8">
      <div className={`rounded-2xl border border-line bg-card shadow-xl shadow-black/10 ${className}`}>{children}</div>
    </div>
  );
}
