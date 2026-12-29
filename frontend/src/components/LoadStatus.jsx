// Shows the loading or error message for a page, and nothing once the data is ready.
export function LoadStatus({ status, what, onRetry }) {
  if (status === 'loading') {
    return <p role="status" className="p-6 text-muted">Loading {what}…</p>;
  }
  if (status === 'error') {
    return (
      <div role="alert" className="p-6 text-muted">
        <p>We could not load the {what}.</p>
        <button type="button" onClick={onRetry} className="mt-3 font-medium text-link underline">
          Try again
        </button>
      </div>
    );
  }
  return null;
}
