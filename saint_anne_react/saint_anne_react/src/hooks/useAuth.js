import { createContext, useContext, useState } from 'react';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken]   = useState(() => localStorage.getItem('sa_token') || '');
  const [user,  setUser]    = useState(() => JSON.parse(localStorage.getItem('sa_user') || '{}'));

  const login = (tok, usr) => {
    setToken(tok); setUser(usr);
    localStorage.setItem('sa_token', tok);
    localStorage.setItem('sa_user', JSON.stringify(usr));
  };

  const logout = () => {
    setToken(''); setUser({});
    localStorage.removeItem('sa_token');
    localStorage.removeItem('sa_user');
  };

  return (
    <AuthCtx.Provider value={{ token, user, login, logout, isAuth: !!token }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
