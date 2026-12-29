import stockPage from '../assets/stock-page.webp';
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
      <section className="mx-auto max-w-5xl px-6 pt-14 sm:pt-20">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Learn to trade without risking real money
        </h1>
        <p className="mt-5 max-w-xl text-lg text-slate-600">
          Practise buying and selling stocks with ₹1,00,000 of virtual cash and simulated prices.
        </p>
        <div className="mt-8">
          <StartButton />
        </div>
        <img
          src={stockPage}
          width="1280"
          height="800"
          alt="A stock page in CashGrid, with the current price, a Buy button and a chart of past prices"
          className="mt-14 h-auto w-full rounded-xl border border-slate-200"
        />
      </section>

      <section aria-labelledby="features" className="mx-auto max-w-5xl px-6 pt-20">
        <h2 id="features" className="text-2xl font-semibold tracking-tight">What you can do</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-3">
          {features.map(({ title, text }) => (
            <div key={title}>
              <dt className="text-lg font-semibold">{title}</dt>
              <dd className="mt-2 text-slate-600">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
