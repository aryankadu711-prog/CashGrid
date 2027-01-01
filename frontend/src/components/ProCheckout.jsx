import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { cycles, formatPrice, openCheckout } from '../lib/pro.js';

const mainButton =
  'w-full rounded-lg bg-action px-5 py-3.5 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90 disabled:opacity-60';

// The card where somebody chooses monthly or yearly, and pays or starts the free week.
// pro is the answer of GET /api/pro. onChange runs when something about the plan changed.
export function ProCheckout({ pro, onChange }) {
  const { user, sessionExpired } = useAuth();
  const [cycle, setCycle] = useState('YEARLY');
  const [busy, setBusy] = useState(''); // what is happening now: 'pay', 'try' or nothing
  const [error, setError] = useState('');
  const [payUrl, setPayUrl] = useState('');

  const priceOf = (name) => pro.plans.find((plan) => plan.cycle === name).pricePaise;
  const saving = 1 - priceOf('YEARLY') / (12 * priceOf('MONTHLY'));

  // Without Razorpay keys, the site uses our own pretend checkout.
  const isPractice = pro.payWith === 'PRACTICE';
  const payLabel = `Subscribe for ${formatPrice(priceOf(cycle))} a ${cycles[cycle].each}`;
  const payStyle = pro.canTry
    ? 'w-full rounded-lg border border-line px-5 py-3.5 font-semibold outline-offset-2 outline-link hover:bg-soft disabled:opacity-60'
    : mainButton;

  // Runs an action with the same handling of errors for both buttons.
  async function run(name, action) {
    setBusy(name);
    setError('');
    try {
      await action();
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  const startTrial = () =>
    run('try', async () => {
      await api('/pro/trial', { method: 'POST' });
      onChange('Your free week has started. Enjoy Pro!');
    });

  const pay = () =>
    run('pay', async () => {
      setPayUrl('');
      const order = await api('/pro/subscribe', { method: 'POST', body: { cycle } });
      let payment;
      try {
        payment = await openCheckout({ ...order, description: `${cycles[cycle].name} plan`, user });
      } catch (err) {
        setPayUrl(order.payUrl); // Razorpay has its own page too, so offer that
        throw err;
      }
      if (!payment) return; // the user closed the window
      await api('/pro/confirm', { method: 'POST', body: payment });
      onChange('Payment received. Welcome to CashGrid Pro!');
    });

  return (
    <section aria-labelledby="checkout-heading" className="rounded-2xl border border-line bg-card p-5 sm:p-7">
      <h2 id="checkout-heading" className="font-medium">Choose your plan</h2>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {Object.entries(cycles).map(([name, { name: label, each }]) => (
          <label
            key={name}
            className="relative cursor-pointer rounded-xl border border-line p-4 outline-offset-2 outline-link hover:bg-soft has-checked:border-link has-checked:bg-picked has-focus-visible:outline-2"
          >
            <input type="radio" name="cycle" value={name} checked={cycle === name} onChange={() => setCycle(name)} className="sr-only" />
            <span className="block text-sm font-medium">{label}</span>
            <span className="mt-2 block font-serif text-3xl leading-none">{formatPrice(priceOf(name))}</span>
            <span className="mt-1 block text-sm text-muted">each {each}</span>
            {name === 'YEARLY' && (
              <span className="mt-2 inline-block rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold">
                Save {Math.floor(saving * 100)}%
              </span>
            )}
          </label>
        ))}
      </div>

      <dl className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
        <dt className="font-medium">CashGrid Pro, {cycles[cycle].name.toLowerCase()}</dt>
        <dd className="font-medium">{formatPrice(priceOf(cycle))}</dd>
      </dl>
      <p className="mt-1 text-sm text-muted">Renews every {cycles[cycle].each} until you cancel.</p>

      <div className="mt-5 space-y-3">
        {pro.canTry && (
          <button type="button" onClick={startTrial} disabled={Boolean(busy)} className={mainButton}>
            {busy === 'try' ? 'Starting…' : 'Try Pro free for 7 days'}
          </button>
        )}
        {isPractice ? (
          <Link to={`/pro/checkout?cycle=${cycle}`} className={`block text-center ${payStyle}`}>{payLabel}</Link>
        ) : (
          <button type="button" onClick={pay} disabled={Boolean(busy)} className={payStyle}>
            {busy === 'pay' ? 'Opening the payment…' : payLabel}
          </button>
        )}
      </div>
      {pro.canTry && <p className="mt-2 text-sm text-muted">The free week needs no card, and it ends by itself.</p>}

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-down-soft px-4 py-3 text-down">
          {error}{' '}
          {payUrl && (
            <a href={payUrl} target="_blank" rel="noreferrer" className="font-medium underline">
              Pay on Razorpay’s page instead
            </a>
          )}
        </p>
      )}

      <div className="mt-5 rounded-xl bg-soft p-4 text-sm">
        {!isPractice ? (
          <>
            <p className="font-medium">Test mode: no real money is taken</p>
            <p className="mt-1 text-muted">
              Don’t use your real card. Use Razorpay’s test card <span className="whitespace-nowrap text-ink">5312 6865 5677 9641</span>, any
              CVV, and any date in the future. You type it in Razorpay’s window, so CashGrid never sees it.
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">Practice payments: no money is taken</p>
            <p className="mt-1 text-muted">The next page has a dummy card and a UPI code to practise with. Please don’t type a real card.</p>
          </>
        )}
      </div>
    </section>
  );
}
