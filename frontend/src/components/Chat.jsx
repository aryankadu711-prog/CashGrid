import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useHarshad } from '../context/ChatContext.jsx';
import { useHarshadTips } from '../hooks/useHarshadTips.js';
import { useSaved } from '../hooks/useSaved.js';
import { talkTime } from '../lib/harshad.js';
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
    <div
      className={`pointer-events-none fixed right-3 z-10 flex flex-col items-end sm:right-6 sm:flex-row ${
        // When he pops up, he rises from the edge of the screen, or from the menu on phones.
        popUp ? 'bottom-[calc(3.5rem+env(safe-area-inset-bottom))] lg:bottom-0' : 'bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-4'
      }`}
    >
      {popUp && (
        <div className="chat-item pointer-events-auto relative mb-2 w-60 rounded-2xl rounded-br-sm border border-line bg-card p-4 pr-9 shadow-2xl sm:mb-24 sm:w-68">
          {popUp.title && <p className="font-serif text-2xl leading-tight">{popUp.title}</p>}
          <p className={popUp.title ? 'mt-1.5 text-sm text-muted' : 'text-sm'}>{popUp.text}</p>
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
        className={`pointer-events-auto shrink-0 outline-offset-2 outline-link transition-transform hover:scale-105 ${
          popUp ? 'harshad-rise w-32 rounded-2xl sm:w-52' : 'size-16 overflow-hidden rounded-full border-2 border-link bg-picked shadow-xl lg:size-20'
        }`}
      >
        {popUp ? <PopUpHarshad key={popUp.text} popUp={popUp} /> : <Harshad view="face" className="size-full" />}
      </button>
    </div>
  );
}

// He waves for a hello, talks for about as long as the text takes, and then stands still.
function PopUpHarshad({ popUp }) {
  const [isTalking, setIsTalking] = useState(true);
  const time = popUp.isHello ? 6_000 : talkTime(popUp.text);

  useEffect(() => {
    const timer = setTimeout(() => setIsTalking(false), time);
    return () => clearTimeout(timer);
  }, [time]);

  return <Harshad view="waist" mood={!isTalking ? 'calm' : popUp.isHello ? 'wave' : 'talk'} className="w-full drop-shadow-2xl" />;
}
