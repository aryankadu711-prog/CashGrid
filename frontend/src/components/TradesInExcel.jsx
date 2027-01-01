// The special place on the Portfolio page for the Excel file with everything the user has traded.
export function TradesInExcel() {
  return (
    <section
      aria-labelledby="excel-heading"
      className="flex flex-wrap items-center gap-x-6 gap-y-5 max-sm:gap-4 rounded-2xl border border-line bg-card p-4 sm:p-6"
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className="size-14 shrink-0 max-sm:size-11">
        <path d="M14 4h20l10 10v27a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="#21a366" />
        <path d="M34 4l10 10H34z" fill="#8fe0b5" />
        <path d="M27 20h12M27 27h12M27 34h12" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        <rect x="3" y="15" width="21" height="21" rx="3" fill="#107c41" />
        <path d="M9 20.5l9 10M18 20.5l-9 10" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="min-w-0 flex-1 basis-56 max-sm:basis-0">
        <h2 id="excel-heading" className="font-serif text-2xl leading-tight sm:text-3xl">All your trades in one Excel file</h2>
        <p className="mt-1 text-muted max-sm:hidden">A summary of your profit, the result of each stock, and every buy and sell you ever made.</p>
      </div>
      {/* A normal link, because the browser downloads this file by itself. */}
      <a
        href="/api/account/tradebook"
        download
        className="rounded-lg bg-action px-5 py-3 font-semibold max-sm:w-full max-sm:text-center text-action-ink outline-offset-2 outline-link hover:opacity-90"
      >
        Download my Excel report
      </a>
    </section>
  );
}
