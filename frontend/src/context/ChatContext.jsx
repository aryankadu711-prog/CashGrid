import { createContext, use, useState } from 'react';
import { useLocation } from 'react-router';
import { useChat } from '../hooks/useChat.js';

const ChatContext = createContext(null);

// The conversation with Harshad. It is here so that every logged-in page can open the chat
// and ask him something right away, with openChat('What do I own?').
export function ChatProvider({ children }) {
  const { pathname } = useLocation();
  const symbol = pathname.startsWith('/stocks/') ? decodeURIComponent(pathname.slice('/stocks/'.length)) : null;
  const { items, busy, ask } = useChat(symbol);
  const [isOpen, setIsOpen] = useState(false);

  function openChat(question) {
    setIsOpen(true);
    if (question && !busy) ask(question);
  }

  const value = { pathname, symbol, items, busy, ask, isOpen, openChat, closeChat: () => setIsOpen(false) };
  return <ChatContext value={value}>{children}</ChatContext>;
}

export function useHarshad() {
  return use(ChatContext);
}
