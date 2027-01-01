import { useAuth } from '../context/AuthContext.jsx';
import { useHarshad } from '../context/ChatContext.jsx';
import { startQuestions } from '../lib/harshad.js';
import { Harshad } from './Harshad.jsx';

// The way to Harshad in the sidebar. Phones have him in the corner.
export function AskHarshadLink() {
  const { openChat } = useHarshad();
  return (
    <button
      type="button"
      onClick={() => openChat()}
      className="mt-1 hidden items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-muted -outline-offset-2 outline-link hover:bg-soft hover:text-ink lg:flex"
    >
      <Harshad view="face" className="size-8 rounded-full bg-picked" />
      Ask Harshad
    </button>
  );
}

// A card with Harshad and a few questions. Pressing one opens the chat with the answer.
// Phones have him in the corner already, so the card is for larger screens.
export function AskHarshad() {
  const { user } = useAuth();
  const { pathname, symbol, openChat } = useHarshad();
  return (
    <section
      aria-labelledby="ask-harshad"
      className="relative hidden items-end gap-2 overflow-hidden rounded-2xl sm:flex border border-line bg-[radial-gradient(circle_at_15%_100%,var(--color-glow),transparent_60%)] bg-card pr-6 sm:gap-6"
    >
      <Harshad view="waist" className="w-44 shrink-0" />
      <div className="min-w-0 flex-1 self-center py-5">
        <h2 id="ask-harshad" className="font-serif text-3xl leading-tight">Ask me anything, {user.name.split(' ')[0]}</h2>
        <p className="mt-1 text-muted">I’m Harshad. I know every price on every day, and all your trades.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {startQuestions(pathname, symbol).map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => openChat(question)}
              className="rounded-full border border-line bg-card px-3 py-1.5 text-left text-sm font-medium text-link outline-offset-2 outline-link hover:bg-soft"
            >
              {question}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
