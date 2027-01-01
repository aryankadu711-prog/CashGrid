import { useState } from 'react';

// An on or off choice that the browser remembers, such as Harshad's voice.
export function useSaved(key, start) {
  const [isOn, setIsOn] = useState(() => (localStorage.getItem(key) ?? (start ? 'on' : 'off')) === 'on');
  function change(next) {
    localStorage.setItem(key, next ? 'on' : 'off');
    setIsOn(next);
  }
  return [isOn, change];
}
