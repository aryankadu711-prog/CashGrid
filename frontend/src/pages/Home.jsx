import { Link } from 'react-router';
import { Harshad } from '../components/Harshad.jsx';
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

      <section aria-labelledby="harshad" className="mx-auto max-w-6xl px-4 pt-24 sm:px-8">
        <div className="flex flex-col-reverse items-center gap-x-12 overflow-hidden rounded-3xl border border-line bg-[radial-gradient(circle_at_25%_100%,var(--color-glow),transparent_60%)] bg-card px-5 pt-8 sm:px-10 md:flex-row md:items-end">
          <Harshad view="waist" mood="talk" className="w-72 shrink-0 md:w-96" />
          <div className="self-center pb-8 md:pt-4 md:pb-12">
            <h2 id="harshad" className="font-serif text-4xl sm:text-5xl">Meet Harshad</h2>
            <p className="mt-4 max-w-md text-lg text-muted">
              Your assistant on every page. He knows what each stock cost on any day, sums up all your trades, and explains trading words in plain English.
            </p>
            <ul className="mt-5 space-y-2">
              {['What was the price of TCS yesterday?', 'What was my best trade?', 'What is a stop-loss?'].map((question) => (
                <li key={question} className="w-fit rounded-2xl rounded-bl-sm border border-line bg-soft px-4 py-2">{question}</li>
              ))}
            </ul>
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
