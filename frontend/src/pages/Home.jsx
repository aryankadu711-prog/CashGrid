import { Link } from 'react-router';
import { LogoMark } from '../components/Logo.jsx';
import { StartButton } from '../components/StartButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

const features = [
  {
    title: 'Buy and sell',
    text: 'Place orders with virtual cash. Your balance, holdings and order history update straight away.',
  },
  {
    title: 'Watch prices move',
    text: 'Simulated prices change every few seconds, and your profit or loss moves with them.',
  },
  {
    title: 'Follow your favourites',
    text: 'Search 29 well-known Indian companies, keep five watchlists and open a chart for each one.',
  },
];

export function Home() {
  usePageTitle('');
  const { user } = useAuth();

  return (
    <>
      <section className="mx-auto flex max-w-6xl flex-col gap-14 px-4 pt-16 sm:px-8 lg:flex-row-reverse lg:items-center lg:justify-between lg:pt-28">
        <div className="mx-auto grid size-40 shrink-0 place-items-center rounded-full border border-line bg-card shadow-[0_0_5rem_var(--color-glow)] lg:mr-16 lg:size-72">
          <LogoMark className="size-14 lg:size-24" />
        </div>

        <div>
          <h1 className="max-w-2xl text-6xl leading-none text-balance sm:text-7xl lg:text-8xl">
            Learn to trade without risking real money
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Practise buying and selling stocks with ₹1,00,000 of virtual cash and simulated prices.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <StartButton />
            {!user && (
              <Link
                to="/login"
                className="rounded-lg border border-line bg-card px-6 py-3.5 font-semibold outline-offset-2 outline-link hover:bg-soft"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="features" className="mx-auto max-w-6xl px-4 pt-24 sm:px-8">
        <h2 id="features" className="font-serif text-4xl">What you can do</h2>
        <dl className="mt-8 grid gap-4 md:grid-cols-3">
          {features.map(({ title, text }) => (
            <div key={title} className="rounded-2xl border border-line bg-card p-6">
              <dt className="text-lg font-medium">{title}</dt>
              <dd className="mt-2 text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
