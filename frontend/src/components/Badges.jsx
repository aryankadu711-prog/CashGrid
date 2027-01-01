// The goals of the user. A badge lights up when count reaches goal.
export function Badges({ badges }) {
  const won = badges.filter(({ count, goal }) => count >= goal).length;

  return (
    <section aria-labelledby="badges-heading" className="h-full rounded-2xl border border-line bg-card p-4 sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="badges-heading" className="font-medium">Badges</h2>
        <p className="text-sm text-muted">{won} of {badges.length} won</p>
      </div>
      <ul aria-labelledby="badges-heading" className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {badges.map(({ name, text, count, goal }) => {
          const isWon = count >= goal;
          return (
            <li key={name} className="flex items-center gap-3">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-full ${
                  isWon ? 'bg-link text-card' : 'border border-line text-muted'
                }`}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={isWon ? 'M5 12.5l4.5 4.5L19 7.5' : 'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z'} />
                </svg>
              </span>
              <div className="min-w-0">
                <p className={isWon ? 'font-medium' : 'font-medium text-muted'}>{name}</p>
                <p className="text-sm text-muted">{text}</p>
                <p className={`text-sm tabular-nums ${isWon ? 'text-up' : 'text-muted'}`}>
                  {isWon ? 'Won' : `${count} of ${goal}`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
