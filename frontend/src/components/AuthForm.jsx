import { useState } from 'react';
import { usePageTitle } from '../hooks/usePageTitle.js';

// Sign up and log in are the same form with different fields, so they share this.
export function AuthForm({ title, fields, submitLabel, busyLabel, onSubmit, footer }) {
  usePageTitle(title);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    const form = Object.fromEntries(new FormData(event.currentTarget));

    setBusy(true);
    setError(null);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  const fieldErrors = error?.fields ?? {};

  return (
    <div className="mx-auto max-w-sm px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {error && Object.keys(fieldErrors).length === 0 && (
          <p role="alert" className="rounded-lg bg-down-soft px-4 py-3 text-down">
            {error.message}
          </p>
        )}

        {fields.map(({ name, label, hint, ...input }) => {
          const message = fieldErrors[name];
          return (
            <div key={name}>
              <label htmlFor={name} className="block font-medium">
                {label}
              </label>
              <input
                id={name}
                name={name}
                aria-invalid={Boolean(message)}
                aria-describedby={message || hint ? `${name}-note` : undefined}
                className="mt-1.5 block w-full rounded-lg border border-field px-3 py-2.5 focus:outline-2 focus:outline-offset-1 focus:outline-link aria-invalid:border-down"
                {...input}
              />
              {(message || hint) && (
                <p id={`${name}-note`} className={`mt-1.5 text-sm ${message ? 'text-down' : 'text-muted'}`}>
                  {message ?? hint}
                </p>
              )}
            </div>
          );
        })}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-action px-4 py-2.5 font-semibold text-action-ink hover:brightness-95 disabled:opacity-60"
        >
          {busy ? busyLabel : submitLabel}
        </button>
      </form>

      <p className="mt-6 text-muted">{footer}</p>
    </div>
  );
}
