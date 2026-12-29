import { createContext, use, useState } from 'react';

const ThemeContext = createContext(null);

// Shares 'light' or 'dark' with every component. public/theme.js chose the first value.
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'light');

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; // index.css changes the colors
    localStorage.setItem('theme', next); // the browser remembers it for the next visit
    setTheme(next);
  }

  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>;
}

export function useTheme() {
  return use(ThemeContext);
}
