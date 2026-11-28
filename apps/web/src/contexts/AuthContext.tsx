'use client';

import * as React from 'react';
import {
  type User,
  authenticateUser,
  createUser,
  createSession,
  getSession,
  destroySession,
} from '@/lib/auth';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => { error?: string };
  register: (schoolName: string, email: string, password: string) => { error?: string };
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    const session = getSession();
    setUser(session);
    setIsLoading(false);
  }, []);

  const login = React.useCallback((email: string, password: string) => {
    const result = authenticateUser(email, password);
    if (result.error) return { error: result.error };
    createSession(result.user!);
    setUser(result.user!);
    return {};
  }, []);

  const register = React.useCallback(
    (schoolName: string, email: string, password: string) => {
      const result = createUser(schoolName, email, password);
      if (result.error) return { error: result.error };
      createSession(result.user!);
      setUser(result.user!);
      return {};
    },
    []
  );

  const logout = React.useCallback(() => {
    destroySession();
    setUser(null);
  }, []);

  const value = React.useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
