import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const shortestWait = 500; // milliseconds, so that Harshad is seen thinking
const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));

// The conversation with Harshad. It lives in the browser only, and is gone after a reload.
// pageSymbol is the stock on the screen, so "price yesterday?" works on a stock page.
export function useChat(pageSymbol) {
  const { sessionExpired } = useAuth();
  const [items, setItems] = useState([]); // { id, from: 'user' or 'harshad', text, links, suggestions }
  const [busy, setBusy] = useState(false);
  const symbol = useRef(null); // the stock of the last answer
  const nextId = useRef(1);

  useEffect(() => {
    symbol.current = pageSymbol;
  }, [pageSymbol]);

  const add = (item) => setItems((list) => [...list, { ...item, id: nextId.current++ }]);

  async function ask(message) {
    add({ from: 'user', text: message });
    setBusy(true);
    try {
      const body = { message, symbol: symbol.current };
      const [answer] = await Promise.all([api('/chat', { method: 'POST', body }), wait(shortestWait)]);
      symbol.current = answer.symbol ?? symbol.current;
      add({ ...answer, from: 'harshad' });
    } catch (err) {
      if (err.status === 401) sessionExpired();
      else add({ from: 'harshad', text: err.message, isError: true });
    } finally {
      setBusy(false);
    }
  }

  return { items, busy, ask };
}
