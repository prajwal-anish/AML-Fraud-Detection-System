import { createContext, useContext, useState, useCallback } from 'react';
import { authAPI } from '../api';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('aml_user')); } catch { return null; }
  });

  const login = useCallback(async (username, password) => {
    const { data } = await authAPI.login(username, password);
    const u = { username, role: data.role, name: data.name };
    localStorage.setItem('aml_tok', data.access_token);
    localStorage.setItem('aml_user', JSON.stringify(u));
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    localStorage.clear();
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
};