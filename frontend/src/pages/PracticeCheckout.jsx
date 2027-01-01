import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { PillButton } from '../components/PillButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { api } from '../lib/api.js';
import { checkCard, formatCard, formatExpiry, testCards } from '../lib/practiceCard.js';
import { cycles, formatPrice } from '../lib/pro.js';

const QRCodeSVG = lazy(() => import('qrcode.react').then((file) => ({ default: file.QRCodeSVG })));

// A sentence and not a payment link, so a payment app that scans it can't send money to anybody.
const QR_TEXT = 'This is a practice payment of CashGrid. No money is taken.';

const emptyCard = { number: '', expiry: '', cvv: '' };
const payButton =
  'w-full rounded-lg bg-action px-5 py-3.5 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90 disabled:opacity-60';

// Our own pretend checkout, for a site without Razorpay keys. What is typed here stays in the browser.
export function PracticeCheckout() {
  usePageTitle('Practice checkout');
  const { updateUser, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const cycle = search.get('cycle') === 'MONTHLY' ? 'MONTHLY' : 'YEARLY';
  const [method, setMethod] = useState('CARD');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { each, pricePaise } = cycles[cycle];
  const price = formatPrice(pricePaise);

  async function pay() {
    setBusy(true);
    setError('');
    try {
      await api('/pro/practice', { method: 'POST', body: { cycle, method } });
      updateUser({ isPro: true });
      navigate('/pro', { replace: true, state: { message: 'Practice payment done. Welcome to CashGrid Pro!' } });
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-8">
      <Link to="/pro" className="text-link underline">Back to CashGrid Pro</Link>
      <div className="mt-5 grid overflow-hidden rounded-2xl border border-line bg-card lg:grid-cols-2">
        <section aria-labelledby="order-heading" className="border-b border-line bg-soft p-5 sm:p-8 lg:border-r lg:border-b-0">
          <h1 id="order-heading" className="text-3xl sm:text-4xl">Subscribe to CashGrid Pro</h1>
          <p className="mt-5 font-serif text-5xl leading-none">
            {price} <span className="font-sans text-base text-muted">a {each}</span>
          </p>
          <div role="group" aria-label="How often to pay" className="mt-6 flex gap-2">
            {Object.entries(cycles).map(([name, { name: label }]) => (
              <PillButton key={name} pressed={cycle === name} onClick={() => setSearch({ cycle: name }, { replace: true })}>
                {label}
              </PillButton>
            ))}
          </div>
          <dl className="mt-8 space-y-3 border-t border-line pt-5">
            <div className="flex justify-between gap-4"><dt>CashGrid Pro, paid every {each}</dt><dd>{price}</dd></div>
            <div className="flex justify-between gap-4 border-t border-line pt-3 font-semibold"><dt>Practice total today</dt><dd>{price}</dd></div>
          </dl>
          <p className="mt-6 text-sm text-muted">
            The same amount is taken every {each}, by itself, until you cancel on the Pro page. All of it is pretend money.
          </p>
        </section>

        <section aria-labelledby="pay-heading" className="p-5 sm:p-8">
          <h2 id="pay-heading" className="font-medium">Pay with</h2>
          <p className="mt-3 rounded-xl bg-gold-soft px-4 py-3 text-sm text-gold">
            This is a practice checkout. No money is taken, so please don’t type a real card.
          </p>
          <div role="group" aria-label="Way to pay" className="mt-5 flex gap-2">
            <PillButton pressed={method === 'CARD'} onClick={() => setMethod('CARD')}>Card</PillButton>
            <PillButton pressed={method === 'UPI'} onClick={() => setMethod('UPI')}>UPI QR</PillButton>
          </div>
          {method === 'CARD' ? <CardForm busy={busy} price={price} onPay={pay} /> : <UpiCode busy={busy} each={each} price={price} onPay={pay} />}
          {error && <p role="alert" className="mt-4 rounded-lg bg-down-soft px-4 py-3 text-down">{error}</p>}
        </section>
      </div>
    </div>
  );
}

function CardForm({ busy, price, onPay }) {
  const [card, setCard] = useState(emptyCard);
  const [errors, setErrors] = useState({});
  const change = (name, format) => (event) => setCard({ ...card, [name]: format(event.target.value) });

  function fillIn() {
    setCard({ number: testCards.good, expiry: `12 / ${String(new Date().getFullYear() + 3).slice(2)}`, cvv: '123' });
    setErrors({});
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = checkCard(card);
    setErrors(found);
    if (Object.keys(found).length === 0) onPay();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5">
      <button type="button" onClick={fillIn} className="font-medium text-link underline outline-offset-2 outline-link">
        Fill in the test card for me
      </button>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <CardField className="col-span-2" label="Card number" placeholder={testCards.good} value={card.number} error={errors.number} onChange={change('number', formatCard)} />
        <CardField label="Expiry date" placeholder="MM / YY" value={card.expiry} error={errors.expiry} onChange={change('expiry', formatExpiry)} />
        <CardField label="CVV" placeholder="123" value={card.cvv} error={errors.cvv} onChange={change('cvv', (text) => text.replace(/\D/g, '').slice(0, 3))} />
      </div>
      <button type="submit" disabled={busy} className={`mt-6 ${payButton}`}>{busy ? 'Paying…' : `Pay ${price} with pretend money`}</button>
      <p className="mt-3 text-sm text-muted">
        To see a payment fail, use <span className="whitespace-nowrap">{testCards.declined}</span>.
      </p>
    </form>
  );
}

// autoComplete is off and the names are unusual, so that a browser doesn't offer a real saved card.
function CardField({ label, error, className = '', ...input }) {
  const id = `practice-${label.toLowerCase().replaceAll(' ', '-')}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="font-medium">{label}</label>
      <input
        id={id}
        name={id}
        inputMode="numeric"
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="mt-1.5 w-full rounded-lg border border-field bg-card px-4 py-3 text-base tabular-nums outline-offset-2 outline-link placeholder:text-muted aria-invalid:border-down"
        {...input}
      />
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-down">{error}</p>}
    </div>
  );
}

function UpiCode({ busy, each, price, onPay }) {
  return (
    <div className="mt-5 text-center">
      {/* White around the code in dark mode too, because cameras need it. */}
      <div className="mx-auto grid size-52 place-items-center rounded-2xl border border-line bg-[#fff]">
        <Suspense fallback={null}>
          <QRCodeSVG value={QR_TEXT} size={176} title="Practice QR code" />
        </Suspense>
      </div>
      <p className="mx-auto mt-4 max-w-sm text-muted">
        In a real app, you scan this once and allow {price} every {each}. That is called UPI Autopay. This code only holds a sentence, so
        scanning it pays nobody.
      </p>
      <button type="button" disabled={busy} onClick={onPay} className={`mt-6 ${payButton}`}>
        {busy ? 'Paying…' : 'Pretend that I scanned and paid'}
      </button>
    </div>
  );
}
