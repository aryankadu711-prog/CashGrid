import { useState } from 'react';
import { EyeIcon } from './EyeIcon.jsx';

// A label, an input, and a hint or an error message below it.
// A password also gets an eye button that shows what was typed.
export function FormField({ name, label, hint, error, type, ...input }) {
  const [isShown, setIsShown] = useState(false);
  const isPassword = type === 'password';

  return (
    <div>
      <label htmlFor={name} className="block font-medium">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={name}
          name={name}
          type={isShown ? 'text' : type}
          // While a password is shown it is normal text, so stop the browser from "correcting" it.
          {...(isPassword && { spellCheck: false, autoCapitalize: 'none', autoCorrect: 'off' })}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${name}-note` : undefined}
          className={`block w-full rounded-lg border border-field py-2.5 pl-3 focus:outline-2 focus:outline-offset-1 focus:outline-link aria-invalid:border-down ${
            isPassword ? 'pr-12 [&::-ms-reveal]:hidden' : 'pr-3' // Edge adds its own eye, and one is enough
          }`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setIsShown(!isShown)}
            aria-label={`${isShown ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            title={isShown ? 'Hide' : 'Show'}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted -outline-offset-2 outline-link hover:text-ink"
          >
            <EyeIcon crossed={isShown} />
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={`${name}-note`} className={`mt-1.5 text-sm ${error ? 'text-down' : 'text-muted'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
