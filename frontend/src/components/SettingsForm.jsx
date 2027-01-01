import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { FormField } from './FormField.jsx';

// A small form on the Account page. onSave gets the values, such as { name: 'Asha' }.
export function SettingsForm({ fields, submitLabel, doneMessage, onSave }) {
  const { sessionExpired } = useAuth();
  const [error, setError] = useState(null);
  const [state, setState] = useState('idle'); // 'idle', 'saving' or 'done'

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setState('saving');
    setError(null);
    try {
      await onSave(Object.fromEntries(new FormData(form)));
      form.reset(); // empties the password fields
      setState('done');
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err);
      setState('idle');
    }
  }

  const fieldErrors = error?.fields ?? {};

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-sm space-y-5">
      {fields.map((field) => (
        <FormField key={field.name} error={fieldErrors[field.name]} {...field} />
      ))}
      {error && Object.keys(fieldErrors).length === 0 && (
        <p role="alert" className="rounded-lg bg-down-soft px-4 py-3 text-down">
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={state === 'saving'}
          className="rounded-lg bg-action px-4 py-2.5 font-semibold text-action-ink hover:opacity-90 disabled:opacity-60"
        >
          {state === 'saving' ? 'Saving…' : submitLabel}
        </button>
        <p role="status" className="text-up">{state === 'done' && doneMessage}</p>
      </div>
    </form>
  );
}
