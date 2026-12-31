import { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('sp_token')));

  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('sp_token');
    if (!token) return;
    const controller = new AbortController();
    api.get('/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        if (data.role !== 'STUDENT') throw Error('Student account required');
        setUser(data);
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        console.error('Student session could not be restored:', err.message);
        // Stay signed in when the server is unreachable; only a rejected session is cleared.
        if (err.isAxiosError && (!err.response || err.response.status >= 500)) setOffline(true);
        else localStorage.removeItem('sp_token');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  const retry = () => {
    setOffline(false);
    setLoading(true);
    setAttempt(n => n + 1);
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/student-login', { email, password });
    if (res.data.user.role !== 'STUDENT') throw new Error('Only student accounts can access this portal');
    localStorage.setItem('sp_token', res.data.token);
    localStorage.removeItem('sp_user');
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, offline, retry }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
