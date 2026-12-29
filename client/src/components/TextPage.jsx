import { usePageTitle } from '../hooks/usePageTitle.js';

// The shared look of the pages that are mostly text.
export function TextPage({ title, pageTitle = title, intro, children }) {
  usePageTitle(pageTitle);
  return (
    <div className="mx-auto max-w-5xl px-6 pt-12">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance">{title}</h1>
      {intro && <p className="mt-5 max-w-2xl text-lg text-slate-600">{intro}</p>}
      <div className="mt-10 max-w-2xl space-y-10">{children}</div>
    </div>
  );
}
