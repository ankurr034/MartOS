import { createContext, useContext, useEffect, useState } from 'react';
import api, { tokens } from '../lib/api.js';

/**
 * Global auth state via Context API.
 * Exposes: user, tenant, loading, isAuthenticated, login, register, logout.
 * On mount it "bootstraps" — if a token exists, it loads the current user.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know if logged in

  useEffect(() => {
    let active = true;
    (async () => {
      if (!tokens.access) { setLoading(false); return; }
      try {
        const { data } = await api.get('/auth/me');
        if (active) { setUser(data.user); setTenant(data.tenant); }
      } catch {
        tokens.clear();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    tokens.set(data);
    setUser(data.user);
    setTenant(data.tenant);
    return data;
  }

  async function register(payload) {
    const { data } = await api.post('/auth/register', payload);
    tokens.set(data);
    setUser(data.user);
    setTenant(data.tenant);
    return data;
  }

  async function logout() {
    try {
      await api.post('/auth/logout', { refreshToken: tokens.refresh });
    } catch {
      /* ignore — log out locally regardless */
    }
    tokens.clear();
    setUser(null);
    setTenant(null);
  }

  const value = {
    user, tenant, loading,
    isAuthenticated: !!user,
    login, register, logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
