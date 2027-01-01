import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { cycles, describePlan, formatDate, formatPrice } from '../lib/pro.js';
import { ProBadge } from './ProBadge.jsx';

const SHOWN = 6; // how many payments to list

// What a Pro member sees: the plan, when it renews, and a way to stop it.
export function ProPlan({ pro, onChange }) {
  const { sessionExpired } = useAuth();
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { subscription } = pro;

  // Practice plans renew on their date too. This shows it without waiting for a month.
  async function handleRenew() {
    setBusy(true);
    setError('');
    try {
      await api('/pro/practice/renew', { method: 'POST' });
      onChange('The next practice payment was taken, as it will be by itself on each date.');
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    setBusy(true);
    setError('');
    try {
      await api('/pro/cancel', { method: 'POST' });
      dialog.current.close();
      onChange('Your plan is cancelled. No more payments will be taken.');
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="plan-heading" className="rounded-2xl border border-line bg-card p-5 sm:p-7">
      <h2 id="plan-heading" className="flex items-center gap-3 font-medium">
        Your plan <ProBadge />
      </h2>
      <p className="mt-4 font-serif text-4xl leading-none">
        {subscription ? `${formatPrice(subscription.pricePaise)} a ${cycles[subscription.cycle].each}` : 'Free week'}
      </p>
      <p className="mt-3 text-muted">{describePlan(pro)}</p>

      {subscription?.isPractice && (
        <>
          <h3 className="mt-6 border-t border-line pt-5 text-sm text-muted">
            Practice payments by {subscription.method === 'UPI' ? 'UPI' : 'card'}
          </h3>
          <ul className="mt-2">
            {subscription.payments.slice(0, SHOWN).map(({ paidAt, amountPaise }, i) => (
              <li key={`${paidAt}-${i}`} className="flex justify-between gap-4 py-1.5">
                <span>{formatDate(paidAt)}</span>
                <span className="tabular-nums">{formatPrice(amountPaise)}</span>
              </li>
            ))}
          </ul>
          {!subscription.willCancel && (
            <button type="button" disabled={busy} onClick={handleRenew} className="mt-2 text-sm font-medium text-link underline outline-offset-2 outline-link">
              Take the next payment now, to see a renewal
            </button>
          )}
        </>
      )}

      {subscription && !subscription.willCancel && (
        <button
          type="button"
          onClick={() => dialog.current.showModal()}
          className="mt-6 block rounded-lg border border-line px-4 py-2.5 font-medium outline-offset-2 outline-link hover:bg-soft"
        >
          Cancel plan…
        </button>
      )}

      <dialog
        ref={dialog}
        onCancel={(event) => busy && event.preventDefault()}
        aria-labelledby="cancel-title"
        className="m-auto w-full max-w-sm rounded-xl bg-card p-6 text-ink shadow-xl backdrop:bg-black/60"
      >
        <h2 id="cancel-title" className="text-xl font-semibold">Cancel CashGrid Pro?</h2>
        <p className="mt-2 text-muted">No more payments will be taken, and you keep Pro for the time that you paid for.</p>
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
            Keep Pro
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleCancel}
            className="rounded-lg bg-down px-4 py-2.5 font-semibold text-card hover:opacity-90 disabled:opacity-60"
          >
            {busy ? 'Cancelling…' : 'Cancel plan'}
          </button>
        </div>
      </dialog>
    </section>
  );
}
