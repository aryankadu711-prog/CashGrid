import { useState } from 'react';
import { PillButton } from './PillButton.jsx';

// Chooses one of the five watchlists, and changes its name.
// onRename saves the name, and throws an error when the server refuses it.
export function ListSwitch({ lists, chosen, onChoose, onRename }) {
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function stopEditing() {
    setIsEditing(false);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name').trim();
    setBusy(true);
    setError('');
    try {
      if (name !== chosen.name) await onRename(chosen.number, name);
      stopEditing();
    } catch (err) {
      setError(err.fields?.name ?? err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-2 rounded-xl bg-soft p-2.5">
      <div role="group" aria-label="Watchlists" className="flex flex-wrap gap-1.5">
        {lists.map((list) => (
          <PillButton
            key={list.number}
            pressed={list.number === chosen.number}
            onClick={() => {
              onChoose(list.number);
              stopEditing();
            }}
          >
            {list.name}
          </PillButton>
        ))}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="mt-2.5">
          <div className="flex gap-2">
            <input
              name="name"
              aria-label="Name of this list"
              defaultValue={chosen.name}
              maxLength={20}
              autoComplete="off"
              autoFocus
              onFocus={(event) => event.target.select()}
              onKeyDown={(event) => event.key === 'Escape' && stopEditing()}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'list-name-error' : undefined}
              className="min-w-0 flex-1 rounded-lg border border-field bg-card px-3 py-1.5 focus:outline-2 focus:outline-link"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-action px-3 py-1.5 text-sm font-semibold text-action-ink hover:opacity-90 disabled:opacity-60"
            >
              Save
            </button>
            <button type="button" onClick={stopEditing} className="px-1 text-sm font-medium text-muted outline-link hover:text-ink">
              Cancel
            </button>
          </div>
          {error && <p id="list-name-error" role="alert" className="mt-1.5 text-sm text-down">{error}</p>}
        </form>
      ) : (
        <p className="mt-2 flex justify-between gap-3 px-1 text-sm text-muted">
          <span>{chosen.stocks.length === 1 ? '1 stock' : `${chosen.stocks.length} stocks`}</span>
          <button type="button" onClick={() => setIsEditing(true)} className="font-medium text-link underline outline-link">
            Rename this list
          </button>
        </p>
      )}
    </div>
  );
}
