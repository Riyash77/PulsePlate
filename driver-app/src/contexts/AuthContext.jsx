import { createContext, useContext, useState } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [signedIn, setSignedIn] = useState(() => Boolean(localStorage.getItem('dp_token')));

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.user.role !== 'DRIVER') throw new Error('Only driver accounts can use this app.');
    localStorage.setItem('dp_token', data.token);
    setSignedIn(true);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('dp_token');
    setSignedIn(false);
  };

  return <AuthContext.Provider value={{ signedIn, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
