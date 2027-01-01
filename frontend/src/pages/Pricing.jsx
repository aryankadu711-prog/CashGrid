import { Link } from 'react-router';
import { ProBadge } from '../components/ProBadge.jsx';
import { StartButton } from '../components/StartButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { cycles, formatPrice, proFeatures } from '../lib/pro.js';

const free = [
  '₹1,00,000 of virtual cash',
  'All stocks on NSE and BSE, with live simulated prices',
  'Charts over five years, and comparing stocks',
  'Limit, stop-loss and target orders',
  'Portfolio, analytics, five watchlists and all your trades in Excel',
  'Harshad, your chat assistant',
];

function Plan({ title, price, note, items, children }) {
  return (
    <section className="flex flex-col rounded-2xl border border-line bg-card p-6 sm:p-8">
      <h2 className="flex items-center gap-3 text-xl font-semibold">{title}</h2>
      <p className="mt-4 font-serif text-5xl leading-none">{price}</p>
      <p className="mt-2 text-muted">{note}</p>
      <ul className="mt-6 mb-8 list-disc space-y-2 pl-5 marker:text-link">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div className="mt-auto">{children}</div>
    </section>
  );
}

export function Pricing() {
  usePageTitle('Pricing');
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-8 sm:pt-16">
      <h1 className="max-w-2xl text-5xl text-balance sm:text-6xl">Free to learn, Pro to go deeper</h1>
      <p className="mt-6 max-w-2xl text-lg text-muted">
        CashGrid is a learning project, so payments are only practice. No real money is taken, and only dummy cards work.
      </p>
      <div className="mt-12 grid gap-5 lg:grid-cols-2">
        <Plan title="Free" price="₹0" note="For as long as you like, without a card" items={free}>
          <StartButton />
        </Plan>
        <Plan
          title={<>CashGrid Pro <ProBadge /></>}
          price={`${formatPrice(cycles.MONTHLY.pricePaise)} a month`}
          note={`Or ${formatPrice(cycles.YEARLY.pricePaise)} a year. The first 7 days are free.`}
          items={['Everything in Free', ...proFeatures.map(({ title }) => title)]}
        >
          <Link
            to={user ? '/pro' : '/signup'}
            className="inline-block rounded-lg border border-field px-6 py-3.5 font-semibold outline-offset-2 outline-link hover:bg-soft"
          >
            {user ? 'See CashGrid Pro' : 'Sign up and try Pro'}
          </Link>
        </Plan>
      </div>
    </div>
  );
}
