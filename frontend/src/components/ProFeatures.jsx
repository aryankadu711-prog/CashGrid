import { proFeatures } from '../lib/pro.js';

export function ProFeatures() {
  return (
    <ul className="space-y-6">
      {proFeatures.map(({ title, text, icon }) => (
        <li key={title} className="flex gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d={icon} />
            </svg>
          </span>
          <div>
            <h3 className="font-medium">{title}</h3>
            <p className="text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
