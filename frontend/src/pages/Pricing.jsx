import { StartButton } from '../components/StartButton.jsx';
import { TextPage } from '../components/TextPage.jsx';

const included = [
  '₹1,00,000 of virtual cash when you sign up',
  'No fees or charges on orders',
  'Live simulated prices and charts',
  'A watchlist, holdings and order history',
];

export function Pricing() {
  return (
    <TextPage
      title="CashGrid is free"
      pageTitle="Pricing"
      intro="There is nothing to buy and no card to add. Real brokers charge fees and taxes on many trades, which CashGrid leaves out."
    >
      <section>
        <h2 className="text-xl font-semibold">What you get</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700 marker:text-emerald-700">
          {included.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <StartButton />
    </TextPage>
  );
}
