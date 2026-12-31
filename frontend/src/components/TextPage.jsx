import { usePageTitle } from '../hooks/usePageTitle.js';

// The shared look of the pages that are mostly text.
export function TextPage({ title, pageTitle = title, intro, children }) {
  usePageTitle(pageTitle);
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-8 sm:pt-16">
        <h1 className="max-w-2xl text-5xl text-balance sm:text-6xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg text-muted">{intro}</p>}
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-8">
        <div className="max-w-2xl space-y-10">{children}</div>
      </div>
    </>
  );
}
