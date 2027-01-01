import { useEffect, useRef, useState } from 'react';
import { useHarshad } from '../context/ChatContext.jsx';
import { useSaved } from '../hooks/useSaved.js';
import { canSpeak, useTalking } from '../hooks/useTalking.js';
import { startQuestions } from '../lib/harshad.js';
import { ChatMessage } from './ChatMessage.jsx';
import { CloseIcon } from './CloseIcon.jsx';
import { Harshad } from './Harshad.jsx';

const waveTime = 2_500;

// The chat, with Harshad on a small stage at the top.
export function ChatWindow({ firstName, popsUp, onPopsUp, onClose }) {
  const { pathname, symbol, items, busy, ask } = useHarshad();
  const [hasVoice, setHasVoice] = useSaved('harshad-voice', false);
  const { isTalking, say, stop } = useTalking(hasVoice);
  const [text, setText] = useState('');
  const [hasArrived, setHasArrived] = useState(false);
  const input = useRef(null);
  const list = useRef(null);
  const newest = items.at(-1);
  const lastSaid = useRef(newest?.id); // so that he doesn't repeat an old answer when the chat opens again
  const welcome = `Hi ${firstName}! I can tell you the price of any stock on any day, sum up all your trading, and explain how things work here. What would you like to know?`;

  useEffect(() => {
    input.current.focus();
    const timer = setTimeout(() => setHasArrived(true), waveTime);
    return () => clearTimeout(timer);
  }, []);

  // Show a new message from its first line. The browser stops at the end by itself.
  useEffect(() => {
    if (!newest) return;
    list.current.scrollTop = busy ? list.current.scrollHeight : list.current.querySelector('[data-newest]').offsetTop - 16;
    if (newest.from === 'user' || newest.id === lastSaid.current) return;
    lastSaid.current = newest.id;
    say(newest.text);
  }, [newest, busy, say]);

  function send(message) {
    if (!message.trim() || busy) return;
    stop();
    ask(message.trim());
    setText('');
    input.current.focus();
  }

  function toggleVoice() {
    stop();
    setHasVoice(!hasVoice);
  }

  // On a phone the window covers the page, so it makes room for the page that a link opens.
  function handleLink() {
    if (window.innerWidth < 1024) onClose();
  }

  const mood = busy ? 'think' : isTalking ? 'talk' : hasArrived ? 'calm' : 'wave';
  const suggestions = newest ? (newest.suggestions ?? []) : startQuestions(pathname, symbol);
  const option = 'rounded-full border border-line bg-card px-3 py-1 text-xs font-medium outline-offset-2 outline-link hover:bg-picked aria-pressed:border-link aria-pressed:text-link';

  return (
    <section
      role="dialog"
      aria-label="Chat with Harshad"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="chat-item fixed inset-x-2 top-4 bottom-2 z-20 flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-2xl sm:top-auto sm:right-6 sm:bottom-6 sm:left-auto sm:h-[min(44rem,calc(100vh-3rem))] sm:w-108"
    >
      <header className="relative flex items-end gap-1 border-b border-line bg-[radial-gradient(circle_at_25%_90%,var(--color-glow),transparent_65%)] bg-soft pr-4 pl-2">
        <Harshad view="waist" mood={mood} className="-mb-px h-32 shrink-0 min-[375px]:h-36 sm:h-48" />
        <div className="min-w-0 flex-1 self-center pt-6">
          <h2 className="font-serif text-3xl leading-none">Harshad</h2>
          <p className="mt-1.5 text-sm text-muted">{busy ? 'Looking it up…' : 'CashGrid’s assistant, not a real person'}</p>
          <p className="mt-3 flex flex-wrap gap-2">
            <button type="button" aria-pressed={popsUp} onClick={() => onPopsUp(!popsUp)} className={option}>
              Tips {popsUp ? 'on' : 'off'}
            </button>
          </p>
        </div>
        <button type="button" aria-label="Close chat" onClick={onClose} className="absolute top-2 right-2 rounded-full p-1.5 text-muted outline-link hover:text-ink">
          <CloseIcon className="size-6" />
        </button>
      </header>

      {/* role="log" makes screen readers read each new message. */}
      <div ref={list} role="log" aria-label="Messages" tabIndex={0} className="relative flex-1 space-y-3 overflow-y-auto p-4 -outline-offset-2 outline-link">
        <ChatMessage item={{ from: 'harshad', text: welcome }} />
        {items.map((item) => (
          <div key={item.id} data-newest={item === newest ? '' : undefined}>
            <ChatMessage item={item} onOpenLink={handleLink} />
          </div>
        ))}
        {busy && (
          <p className="flex w-fit gap-1.5 rounded-2xl rounded-bl-md bg-soft px-4 py-4">
            <span className="sr-only">Harshad is looking it up</span>
            {[0, 1, 2].map((number) => (
              <span key={number} aria-hidden="true" className="chat-dot size-2 rounded-full bg-muted" style={{ animationDelay: `${number * 0.15}s` }} />
            ))}
          </p>
        )}
        {!busy && suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {suggestions.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => send(question)}
                className="rounded-full border border-line px-3 py-1.5 text-left text-sm font-medium text-link outline-offset-2 outline-link hover:bg-soft"
              >
                {question}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(text);
        }}
        className="flex gap-2 border-t border-line p-3"
      >
        {/* text-base stops iPhones from zooming in. */}
        <input
          ref={input}
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={300}
          aria-label="Your question"
          placeholder="Ask Harshad something"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-full border border-field bg-card px-4 py-2 text-base outline-offset-2 outline-link placeholder:text-muted"
        />
        {canSpeak() && (
          <button
            type="button"
            aria-label="Read answers aloud"
            aria-pressed={hasVoice}
            title={hasVoice ? 'Voice is on' : 'Voice is off'}
            onClick={toggleVoice}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-field text-muted outline-offset-2 outline-link hover:bg-soft aria-pressed:border-link aria-pressed:bg-picked aria-pressed:text-link"
          >
            <SpeakerIcon isOn={hasVoice} />
          </button>
        )}
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className="rounded-full bg-action px-4 py-2 font-medium text-action-ink outline-offset-2 outline-link disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}

// A speaker with sound waves when the voice is on, and with a cross when it is off.
function SpeakerIcon({ isOn }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
      <path d={isOn ? 'M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5'} />
    </svg>
  );
}
