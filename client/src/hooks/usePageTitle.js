import { useEffect } from 'react';

// Sets the text on the browser tab.
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | CashGrid` : 'CashGrid';
  }, [title]);
}
