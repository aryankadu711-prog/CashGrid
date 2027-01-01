import { useCallback, useEffect, useRef, useState } from 'react';
import { talkTime } from '../lib/harshad.js';

const SPEED = 1.3; // 1 is the ordinary speed of the voice

export const canSpeak = () => 'speechSynthesis' in window;

// Makes Harshad talk: his mouth moves, and with the voice on, the browser reads the text aloud.
// The voices belong to the browser or the device, so they cost nothing and need no key.
export function useTalking(hasVoice) {
  const [isTalking, setIsTalking] = useState(false);
  const timer = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    if (canSpeak()) window.speechSynthesis.cancel();
    setIsTalking(false);
  }, []);

  const say = useCallback(
    (text) => {
      stop();
      setIsTalking(true);
      if (!hasVoice || !canSpeak()) {
        timer.current = setTimeout(stop, talkTime(text));
        return;
      }
      const speech = new SpeechSynthesisUtterance(text.replaceAll('•', ''));
      speech.lang = 'en-IN';
      speech.rate = SPEED;
      const voices = window.speechSynthesis.getVoices().filter(({ lang }) => /^en[-_]IN/.test(lang));
      speech.voice = voices.find(({ name }) => /rishi|ravi|prabhat|male/i.test(name) && !/female/i.test(name)) ?? voices[0] ?? null;
      speech.onend = () => setIsTalking(false);
      // A refused or cancelled voice must not leave his mouth moving.
      speech.onerror = ({ error }) => error !== 'canceled' && error !== 'interrupted' && setIsTalking(false);
      window.speechSynthesis.speak(speech);
    },
    [hasVoice, stop],
  );

  useEffect(() => stop, [stop]); // quiet when he leaves the page

  return { isTalking, say, stop };
}
