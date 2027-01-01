import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { greetAgain } from '../lib/harshad.js';

// Context shares the logged-in user with every page, without passing it down by hand.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status is 'loading', 'ready' or 'error'. When it is 'ready', user is null for a visitor.
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);

  // The page can't read the login cookie, so it asks the server who is logged in.
  const checkSession = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await api('/auth/me');
      setUser(data.user);
      setStatus('ready');
    } catch (error) {
      setUser(null);
      setStatus(error.status === 401 ? 'ready' : 'error');
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Call this when the server says the login has run out. The guard then shows the login page.
  const sessionExpired = useCallback(() => setUser(null), []);

  // Call this when something about the user changed, such as { name: 'Asha' }.
  const updateUser = useCallback((changes) => setUser((old) => old && { ...old, ...changes }), []);

  // Call this after an order, with the new balance from the server.
  const updateCash = useCallback((cashPaise) => updateUser({ cashPaise }), [updateUser]);

  const value = useMemo(
    () => ({
      status,
      user,
      checkSession,
      async signUp(form) {
        const data = await api('/auth/signup', { method: 'POST', body: form });
        greetAgain();
        setUser(data.user);
        setStatus('ready');
      },
      async logIn(form) {
        const data = await api('/auth/login', { method: 'POST', body: form });
        greetAgain();
        setUser(data.user);
        setStatus('ready');
      },
      async logOut() {
        await api('/auth/logout', { method: 'POST' });
        setUser(null);
      },
      sessionExpired,
      updateUser,
      updateCash,
    }),
    [status, user, checkSession, sessionExpired, updateUser, updateCash],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  return use(AuthContext);
}
