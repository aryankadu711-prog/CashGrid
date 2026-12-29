import { useState } from 'react';
import { Header } from './Header.jsx';

// Sign up and log in are the same form with different fields, so they share this.
export function AuthForm({ title, fields, submitLabel, busyLabel, onSubmit, footer }) {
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
    <div className="min-h-screen bg-white text-slate-900">
      <Header />
      <main className="mx-auto max-w-sm px-6 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          {error && Object.keys(fieldErrors).length === 0 && (
            <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-red-800">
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
                  className="mt-1.5 block w-full rounded-lg border border-slate-400 px-3 py-2.5 focus:outline-2 focus:outline-offset-1 focus:outline-emerald-700 aria-invalid:border-red-600"
                  {...input}
                />
                {(message || hint) && (
                  <p id={`${name}-note`} className={`mt-1.5 text-sm ${message ? 'text-red-700' : 'text-slate-600'}`}>
                    {message ?? hint}
                  </p>
                )}
              </div>
            );
          })}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {busy ? busyLabel : submitLabel}
          </button>
        </form>

        <p className="mt-6 text-slate-600">{footer}</p>
      </main>
    </div>
  );
}
