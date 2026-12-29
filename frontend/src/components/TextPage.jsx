import { usePageTitle } from '../hooks/usePageTitle.js';

// The shared look of the pages that are mostly text.
export function TextPage({ title, pageTitle = title, intro, children }) {
  usePageTitle(pageTitle);
  return (
    <>
      <div className="bg-brand text-white">
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-8">
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance">{title}</h1>
          {intro && <p className="mt-5 max-w-2xl text-lg">{intro}</p>}
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-8">
        <div className="max-w-2xl space-y-10">{children}</div>
      </div>
    </>
  );
}
