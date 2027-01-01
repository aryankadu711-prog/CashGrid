import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

// Empties the account after asking once more. onDone runs when the account is empty.
export function StartAgain({ onDone }) {
  const { updateUser, sessionExpired } = useAuth();
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    setError('');
    try {
      const { user } = await api('/account/start-again', { method: 'POST' });
      updateUser(user);
      dialog.current.close();
      setDone(true);
      onDone();
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="max-w-xl text-muted">
        This deletes all your stocks, orders, waiting orders and badges, and gives you ₹1,00,000 of virtual cash
        again. Your watchlists and alerts stay. Download your tradebook first if you want to keep your orders.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => dialog.current.showModal()}
          className="rounded-lg border border-down px-4 py-2.5 font-semibold text-down hover:bg-down-soft"
        >
          Start again…
        </button>
        <p role="status" className="text-up">{done && 'Your account is fresh. Good luck!'}</p>
      </div>

      <dialog
        ref={dialog}
        onCancel={(event) => busy && event.preventDefault()}
        aria-labelledby="again-title"
        className="m-auto w-full max-w-sm rounded-xl bg-card p-6 text-ink shadow-xl backdrop:bg-black/60"
      >
        <h2 id="again-title" className="text-xl font-semibold">Delete everything and start again?</h2>
        <p className="mt-2 text-muted">You can’t undo this.</p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-down-soft px-4 py-3 text-down">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={() => dialog.current.close()}
            className="rounded-lg border border-line px-4 py-2.5 font-medium hover:bg-soft disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className="rounded-lg bg-down px-4 py-2.5 font-semibold text-card hover:opacity-90 disabled:opacity-60"
          >
            {busy ? 'Deleting…' : 'Delete and start again'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
