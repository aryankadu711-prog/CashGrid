import { REPO_URL } from '../components/PublicLayout.jsx';
import { TextPage } from '../components/TextPage.jsx';

const questions = [
  {
    question: 'Can I lose or win real money?',
    answer: 'No. All cash in CashGrid is virtual. You can’t add real money or take any out.',
  },
  {
    question: 'Why is a price different from the real market?',
    answer: 'Prices are simulated. They start from made-up values and move in small random steps.',
  },
  {
    question: 'Why did my order cost slightly more or less than the window showed?',
    answer:
      'Prices keep moving. An order uses the price at the moment it reaches the server, and the message afterwards shows the exact total.',
  },
  {
    question: 'What are limit, stop-loss and target orders?',
    answer:
      'They wait for a price. A limit order buys when a price falls to yours, or sells when it rises to yours. A stop-loss sells when a price falls too far, and a target sells when it rises enough. Simulated prices only move while someone has CashGrid open, so that is when orders go through.',
  },
  {
    question: 'How do price alerts work?',
    answer:
      'Open a stock, press the bell and choose a price. You get a message when the price gets there, and nothing is bought or sold. If you are away, the bell shows how many alerts went off.',
  },
  {
    question: 'Who is Harshad?',
    answer:
      'Harshad is a chatbot, in the corner of every page once you log in. Ask about a price on any day, your own trades, or how something works. Harshad is a program that looks things up in CashGrid, not a person, and gives no advice on what to buy.',
  },
  {
    question: 'Does CashGrid Pro cost real money?',
    answer:
      'No. Payments run in Razorpay’s test mode, so please use a test card and never your real one. You type the card in Razorpay’s own window, and CashGrid never sees it. You can cancel at any time on the Pro page, and the free week ends by itself.',
  },
  {
    question: 'Why did my waiting order fail?',
    answer:
      'CashGrid does not set your cash or shares aside. If you no longer have enough of them when the price gets there, the order fails and the Orders page says why.',
  },
  {
    question: 'Why is the site slow to open sometimes?',
    answer: 'It goes to sleep when nobody has used it for a while. The first visit can take about a minute.',
  },
  {
    question: 'I forgot my password. Can I reset it?',
    answer:
      'Not yet. For now, you can create a new account with a different email. If you still know your password, you can change it on your Account page.',
  },
];

export function Support() {
  return (
    <TextPage title="Support" intro="Answers to common questions about CashGrid.">
      <div className="border-t border-line">
        {questions.map(({ question, answer }) => (
          <details key={question} className="border-b border-line py-4">
            <summary className="cursor-pointer font-medium">{question}</summary>
            <p className="mt-3 text-muted">{answer}</p>
          </details>
        ))}
      </div>
      <section>
        <h2 className="text-xl font-semibold">Found a problem?</h2>
        <p className="mt-3 text-muted">
          Describe it in{' '}
          <a href={`${REPO_URL}/issues`} className="font-medium text-link underline">
            a GitHub issue
          </a>
          . Issues are public, so please leave out your email and password.
        </p>
      </section>
    </TextPage>
  );
}
