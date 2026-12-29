// Shows the loading or error message for a page, and nothing once the data is ready.
export function LoadStatus({ status, what, onRetry }) {
  if (status === 'loading') {
    return <p role="status" className="mt-8 text-slate-600">Loading {what}…</p>;
  }
  if (status === 'error') {
    return (
      <div role="alert" className="mt-8 text-slate-700">
        <p>We could not load the {what}.</p>
        <button type="button" onClick={onRetry} className="mt-3 font-medium text-emerald-700 underline">
          Try again
        </button>
      </div>
    );
  }
  return null;
}
