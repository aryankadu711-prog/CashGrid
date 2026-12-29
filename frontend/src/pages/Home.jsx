import dashboard from '../assets/dashboard.webp';
import { StartButton } from '../components/StartButton.jsx';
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
    text: 'Search 29 well-known Indian companies, keep a watchlist and open a chart for each one.',
  },
];

export function Home() {
  usePageTitle('');

  return (
    <>
      {/* The picture is pulled up so that it overlaps the blue area. */}
      <section className="bg-brand text-white">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-52 sm:px-8 sm:pt-16 sm:pb-72">
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Learn to trade without risking real money
          </h1>
          <p className="mt-5 max-w-xl text-lg">
            Practise buying and selling stocks with ₹1,00,000 of virtual cash and simulated prices.
          </p>
          <div className="mt-8">
            <StartButton />
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-40 max-w-6xl px-4 sm:-mt-60 sm:px-8">
        <img
          src={dashboard}
          width="1280"
          height="800"
          alt="The CashGrid dashboard, with the account value, a list of stocks and a price chart"
          className="h-auto w-full rounded-2xl border border-line shadow-xl shadow-black/10"
        />
      </div>

      <section aria-labelledby="features" className="mx-auto max-w-6xl px-4 pt-20 sm:px-8">
        <h2 id="features" className="text-2xl font-semibold tracking-tight">What you can do</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-3">
          {features.map(({ title, text }) => (
            <div key={title}>
              <dt className="text-lg font-semibold">{title}</dt>
              <dd className="mt-2 text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
