import { useEffect, useState } from 'react';
import { tipFor } from '../lib/harshad.js';

const greetedKey = 'harshad-said-hi';
const tipsKey = 'harshad-tips';
const staysFor = 14_000; // milliseconds
const comesAfter = 2_500; // so that the page is seen first
const quietFor = 45_000; // between two visits of his

// Decides when Harshad pops up: a hello once, and then a tip for each new page, until the browser tab is closed.
// Gives what he says now, or null, and a function that sends him away.
export function useHarshadTips({ firstName, pathname, symbol, isOff, isOpen }) {
  const [popUp, setPopUp] = useState(() =>
    sessionStorage.getItem(greetedKey)
      ? null
      : { isHello: true, title: `Hi ${firstName}, I’m Harshad!`, text: 'I’m your CashGrid assistant. Ask me about any stock, your trades or this website.' },
  );
  const [lastTime, setLastTime] = useState(() => (popUp ? Date.now() : 0));

  // Once the chat is open, there is no need to call anybody.
  useEffect(() => {
    if (isOpen) setPopUp(null);
  }, [isOpen]);

  useEffect(() => {
    if (!popUp) return undefined;
    if (popUp.isHello) sessionStorage.setItem(greetedKey, 'yes');
    const timer = setTimeout(() => setPopUp(null), staysFor);
    return () => clearTimeout(timer);
  }, [popUp]);

  useEffect(() => {
    const page = symbol ? 'stock' : pathname; // one tip for all stocks
    const seen = JSON.parse(sessionStorage.getItem(tipsKey) ?? '[]');
    const tip = tipFor(pathname, symbol);
    if (isOff || isOpen || popUp || !tip || seen.includes(page)) return undefined;

    const timer = setTimeout(() => {
      sessionStorage.setItem(tipsKey, JSON.stringify([...seen, page]));
      setLastTime(Date.now());
      setPopUp(tip);
    }, Math.max(comesAfter, lastTime + quietFor - Date.now()));
    return () => clearTimeout(timer); // the user opened another page before he came
  }, [pathname, symbol, isOff, isOpen, popUp, lastTime]);

  return [popUp, () => setPopUp(null)];
}
