'use client';

import * as React from 'react';

export interface User {
  id: string;
  email: string;
  schoolName: string;
  role: string;
  createdAt: string;
  /** active = may use the platform; pending = waits for an administrator; blocked = switched off */
  status: 'active' | 'pending' | 'blocked';
  /** platform administrator: sees the "Users" section and lets other accounts in */
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  register: (schoolName: string, email: string, password: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  /** asks the server again (for example after an administrator has let the account in) */
  refresh: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const refresh = React.useCallback(
    () =>
      fetch('/api/auth/me', { credentials: 'include' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => setUser(data?.user ?? null))
        .catch(() => {})
        .finally(() => setIsLoading(false)),
    []
  );

  // Restore session on mount via /api/auth/me
  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = React.useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || 'Login failed' };
      setUser(data.user);
      return {};
    } catch {
      return { error: 'Network error' };
    }
  }, []);

  const register = React.useCallback(
    async (schoolName: string, email: string, password: string) => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password, schoolName }),
        });
        const data = await res.json();
        if (!res.ok) return { error: data.error || 'Register failed' };
        setUser(data.user);
        return {};
      } catch {
        return { error: 'Network error' };
      }
    },
    []
  );

  const logout = React.useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setUser(null);
  }, []);

  const value = React.useMemo(
    () => ({ user, isLoading, login, register, logout, refresh }),
    [user, isLoading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
