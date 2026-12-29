import { REPO_URL } from '../components/PublicLayout.jsx';
import { TextPage } from '../components/TextPage.jsx';

export function About() {
  return (
    <TextPage
      title="A safe place to learn how trading works"
      pageTitle="About"
      intro="Placing your first order is easier when nothing is at stake. CashGrid gives you virtual money and a market that moves, so you can learn by trying."
    >
      <section>
        <h2 className="text-xl font-semibold">What is real and what is not</h2>
        <p className="mt-3 text-slate-700">
          The company names are real. The prices are not: the server makes them up in small random steps, and
          they don’t follow the stock market. Doing well here does not mean a real investment would do well.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold">How it is built</h2>
        <p className="mt-3 text-slate-700">
          CashGrid is a full-stack project made with MongoDB, Express, React and Node.js. The code is open for
          anyone to read{' '}
          <a href={REPO_URL} className="font-medium text-emerald-700 underline">
            on GitHub
          </a>
          .
        </p>
      </section>
    </TextPage>
  );
}
