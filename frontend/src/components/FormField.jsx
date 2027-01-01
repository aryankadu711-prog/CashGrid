// A label, an input, and a hint or an error message below it.
export function FormField({ name, label, hint, error, ...input }) {
  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${name}-note` : undefined}
        className="mt-1.5 block w-full rounded-lg border border-field px-3 py-2.5 focus:outline-2 focus:outline-offset-1 focus:outline-link aria-invalid:border-down"
        {...input}
      />
      {(error || hint) && (
        <p id={`${name}-note`} className={`mt-1.5 text-sm ${error ? 'text-down' : 'text-muted'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
