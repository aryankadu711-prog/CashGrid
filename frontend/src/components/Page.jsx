// The two parts of most pages: the title at the top, and the large card below it.

export function PageTop({ children }) {
  return <div className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:px-8">{children}</div>;
}

export function PageCard({ children, className = '' }) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <div className={`rounded-2xl border border-line bg-card ${className}`}>{children}</div>
    </div>
  );
}
