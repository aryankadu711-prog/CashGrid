import { useEffect, useState } from 'react';

// true as soon as the page is scrolled further down than this many pixels.
export function useIsScrolled(pixels) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const check = () => setIsScrolled(window.scrollY > pixels);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [pixels]);

  return isScrolled;
}
