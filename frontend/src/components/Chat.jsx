import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useChat } from '../hooks/useChat.js';
import { ChatMessage } from './ChatMessage.jsx';
import { Harshad } from './Harshad.jsx';

const greetedKey = 'harshad-said-hi';
const helloTime = 12_000; // how long his hello stays, in milliseconds
const talkTime = 2_500;

// Questions to start with, which fit the page that is open.
function startQuestions(path, symbol) {
  if (symbol) return [`Tell me about ${symbol}`, `${symbol} price yesterday`, `How did ${symbol} do in the last year?`];
  if (path === '/markets') return ['Which stocks rose most today?', 'How is the market today?', 'What are NSE and BSE?'];
  if (path === '/orders') return ['What did I buy this month?', 'What is a limit order?', 'Sum up my trading'];
  if (path === '/portfolio' || path === '/analytics') return ['Sum up my trading', 'What was my best trade?', 'What do I own?'];
  return ['Sum up my trading', 'What was the price of TCS yesterday?', 'How do I use this website?'];
}

// Harshad in the corner of every logged-in page. Pressing him opens the chat.
export function Chat() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const symbol = pathname.startsWith('/stocks/') ? decodeURIComponent(pathname.slice('/stocks/'.length)) : null;
  const { items, busy, ask } = useChat(symbol);
  const [isOpen, setIsOpen] = useState(false);
  // He says hi once, until the browser tab is closed.
  const [saysHi, setSaysHi] = useState(() => !sessionStorage.getItem(greetedKey));
  const openButton = useRef(null);
  const firstName = user.name.split(' ')[0];

  useEffect(() => {
    if (!saysHi) return undefined;
    sessionStorage.setItem(greetedKey, 'yes');
    const timer = setTimeout(() => setSaysHi(false), helloTime);
    return () => clearTimeout(timer);
  }, [saysHi]);

  function open() {
    setSaysHi(false);
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
    // The button comes back after this update, and then the keyboard should be on it again.
    setTimeout(() => openButton.current?.focus());
  }

  if (isOpen) {
    return <ChatWindow firstName={firstName} items={items} busy={busy} ask={ask} questions={startQuestions(pathname, symbol)} onClose={close} />;
  }

  return (
    <div className="pointer-events-none fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 flex items-end gap-2 sm:right-6 lg:bottom-6">
      {saysHi && (
        <div className="chat-item pointer-events-auto mb-4 flex max-w-60 items-start gap-2 rounded-2xl rounded-br-md border border-line bg-card p-3.5 text-sm shadow-xl">
          <p>
            <span className="block font-medium">Hi {firstName}, I’m Harshad!</span>
            <span className="text-muted">Press me to ask anything about CashGrid.</span>
          </p>
          <button
            type="button"
            aria-label="Close Harshad’s hello"
            onClick={() => setSaysHi(false)}
            className="-m-1 rounded-full p-1 text-muted outline-link hover:text-ink"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      )}
      <button
        ref={openButton}
        type="button"
        onClick={open}
        aria-label="Chat with Harshad"
        title="Chat with Harshad"
        className="pointer-events-auto size-14 shrink-0 overflow-hidden rounded-full border border-line bg-picked shadow-xl outline-offset-2 outline-link transition-transform hover:scale-105 lg:size-16"
      >
        <Harshad mood={saysHi ? 'wave' : 'calm'} className="size-full" />
      </button>
    </div>
  );
}

function ChatWindow({ firstName, items, busy, ask, questions, onClose }) {
  const [text, setText] = useState('');
  const [hasArrived, setHasArrived] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const input = useRef(null);
  const list = useRef(null);
  const newest = items.at(-1);

  useEffect(() => {
    input.current.focus();
    const timer = setTimeout(() => setHasArrived(true), talkTime);
    return () => clearTimeout(timer);
  }, []);

  // Show a new message from its first line. The browser stops at the end by itself.
  useEffect(() => {
    if (!newest) return undefined;
    list.current.scrollTop = busy ? list.current.scrollHeight : list.current.querySelector('[data-newest]').offsetTop - 16;
    if (newest.from === 'user') return undefined;
    setIsTalking(true);
    const timer = setTimeout(() => setIsTalking(false), talkTime);
    return () => clearTimeout(timer);
  }, [newest, busy]);

  function send(message) {
    if (!message.trim() || busy) return;
    ask(message.trim());
    setText('');
    input.current.focus();
  }

  // On a phone the window covers the page, so it makes room for the page that a link opens.
  function handleLink() {
    if (window.innerWidth < 1024) onClose();
  }

  const mood = busy ? 'think' : isTalking ? 'talk' : hasArrived ? 'calm' : 'wave';
  const suggestions = newest ? (newest.suggestions ?? []) : questions;

  return (
    <section
      role="dialog"
      aria-label="Chat with Harshad"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="chat-item fixed inset-x-2 top-16 bottom-2 z-20 flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-2xl sm:top-auto sm:right-6 sm:bottom-6 sm:left-auto sm:h-[min(40rem,calc(100vh-3rem))] sm:w-100"
    >
      <header className="flex items-center gap-3 border-b border-line bg-soft px-4 pt-3">
        <Harshad mood={mood} className="size-20 shrink-0" />
        <div className="min-w-0 flex-1 pb-3">
          <h2 className="font-serif text-2xl">Harshad</h2>
          <p className="text-sm text-muted">{busy ? 'Looking it up…' : 'CashGrid’s helper, not a real person'}</p>
        </div>
        <button type="button" aria-label="Close chat" onClick={onClose} className="self-start rounded-full p-1 text-muted outline-link hover:text-ink">
          <CloseIcon className="size-6" />
        </button>
      </header>

      {/* role="log" makes screen readers read each new message. */}
      <div ref={list} role="log" aria-label="Messages" tabIndex={0} className="relative flex-1 space-y-3 overflow-y-auto p-4 -outline-offset-2 outline-link">
        <ChatMessage
          item={{
            from: 'harshad',
            text: `Hi ${firstName}! I can tell you the price of any stock on any day, sum up all your trading, and explain how things work here. What would you like to know?`,
          }}
        />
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

function CloseIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M7 7l10 10M17 7L7 17" />
    </svg>
  );
}
