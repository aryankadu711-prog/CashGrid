import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useHarshad } from '../context/ChatContext.jsx';
import { useHarshadTips } from '../hooks/useHarshadTips.js';
import { useIsScrolled } from '../hooks/useIsScrolled.js';
import { useSaved } from '../hooks/useSaved.js';
import { calls, talkTime } from '../lib/harshad.js';
import { ChatWindow } from './ChatWindow.jsx';
import { CloseIcon } from './CloseIcon.jsx';
import { Harshad } from './Harshad.jsx';

// Harshad in the corner of every logged-in page. He pops up with a hello or a tip,
// and pressing him opens the chat.
export function Chat() {
  const { user } = useAuth();
  const { pathname, symbol, isOpen, openChat, closeChat } = useHarshad();
  const [popsUp, setPopsUp] = useSaved('harshad-pops-up', true);
  const firstName = user.name.split(' ')[0];
  const [popUp, sendAway] = useHarshadTips({ firstName, pathname, symbol, isOff: !popsUp, isOpen });
  const openButton = useRef(null);
  const isScrolled = useIsScrolled(40);
  // His entry after a login is the largest. For a tip he is smaller, and then he waits in the corner.
  const size = popUp?.isHello ? 'w-52 sm:w-88' : popUp ? 'w-32 sm:w-52' : 'w-18 sm:w-32';
  // On phones he stands in the corner at the top of a page, and looks around the edge below that,
  // so that he is never in front of a chart.
  const aside = isScrolled && !popUp ? 'max-sm:translate-x-[70%]' : '';

  function open(question) {
    sendAway();
    openChat(question);
  }

  function close() {
    closeChat();
    // The button comes back after this update, and then the keyboard should be on it again.
    setTimeout(() => openButton.current?.focus());
  }

  if (isOpen) return <ChatWindow firstName={firstName} popsUp={popsUp} onPopsUp={setPopsUp} onClose={close} />;

  return (
    // He stands on the edge of the screen, or on the menu on phones.
    <div className="pointer-events-none fixed right-2 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 flex flex-col items-end sm:right-4 sm:flex-row lg:bottom-0">
      {popUp && (
        <div className={`chat-item pointer-events-auto relative mb-2 rounded-2xl rounded-br-sm border border-line bg-card p-4 pr-9 shadow-2xl ${
            popUp.isHello ? 'w-64 sm:mb-52 sm:w-80 sm:p-6 sm:pr-10' : 'w-60 sm:mb-24 sm:w-68'
          }`}>
          {popUp.title && <p className="font-serif text-2xl leading-tight sm:text-4xl">{popUp.title}</p>}
          <p className={popUp.title ? 'mt-1.5 text-sm text-muted sm:text-base' : 'text-sm'}>{popUp.text}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <button
              type="button"
              onClick={() => open(popUp.ask)}
              className="rounded-full bg-action px-3.5 py-1.5 text-left font-medium text-action-ink outline-offset-2 outline-link hover:opacity-90"
            >
              {popUp.ask ?? 'Chat with me'}
            </button>
            {!popUp.isHello && (
              <button
                type="button"
                onClick={() => {
                  setPopsUp(false);
                  sendAway();
                }}
                className="text-muted underline underline-offset-4 outline-offset-2 outline-link hover:text-ink"
              >
                No more tips
              </button>
            )}
          </p>
          <button
            type="button"
            aria-label={popUp.isHello ? 'Close Harshad’s hello' : 'Close Harshad’s tip'}
            onClick={sendAway}
            className="absolute top-2 right-2 rounded-full p-1.5 text-muted outline-link hover:text-ink"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      )}
      <button
        ref={openButton}
        type="button"
        onClick={() => open()}
        aria-label="Chat with Harshad"
        title="Chat with Harshad"
        className={`harshad-rise group pointer-events-auto relative shrink-0 rounded-2xl outline-offset-2 outline-link transition-[width,translate] duration-700 ${size} ${aside}`}
      >
        <LivingHarshad popUp={popUp} />
        {!popUp && !aside && <Call />}
      </button>
    </div>
  );
}

const callTime = 8_000; // milliseconds for each line

// The line above his head. The button already has a name, so screen readers skip this.
function Call() {
  const [number, setNumber] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setNumber((old) => (old + 1) % calls.length), callTime);
    return () => clearInterval(timer);
  }, []);

  return (
    <span
      key={number}
      aria-hidden="true"
      className={`chat-item absolute right-0 bottom-full mb-1 rounded-full rounded-br-sm bg-action px-3 py-1 text-xs font-semibold whitespace-nowrap text-action-ink shadow-lg ${
        number > 0 ? 'max-sm:hidden' : '' // on phones, one line is enough
      }`}
    >
      {calls[number]}
    </span>
  );
}

const restTime = 9_000; // between two small movements, in milliseconds
const moveTime = 2_600;

// He waves for a hello and talks during a tip. In between he stands there, and waves or gestures now and then.
function LivingHarshad({ popUp }) {
  const [mood, setMood] = useState('calm');

  useEffect(() => {
    let timer;
    const next = (moods, [time, ...times]) => {
      setMood(moods[0]);
      timer = setTimeout(() => next([...moods.slice(1), moods[0]], [...times, time]), time);
    };
    if (popUp) {
      setMood(popUp.isHello ? 'wave' : 'talk');
      timer = setTimeout(() => setMood('calm'), popUp.isHello ? 6_000 : talkTime(popUp.text));
    } else {
      next(['calm', 'think', 'calm', 'wave'], [restTime, moveTime, restTime, moveTime]);
    }
    return () => clearTimeout(timer);
  }, [popUp]);

  return <Harshad view="waist" mood={mood} className="w-full drop-shadow-2xl" />;
}
