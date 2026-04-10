/**
 * AuthContext — Single source of truth for authentication state.
 * 
 * ARCHITECTURE:
 * - Wraps entire app; provides user/session/loading to all components
 * - Uses supabase.auth.getSession() on mount (single call)
 * - Listens to onAuthStateChange for login/logout/token refresh
 * - Exposes loginWithGoogle() and logout() helpers
 * - Three states: loading → authenticated | unauthenticated
 * - No localStorage caching of user objects (Supabase handles persistence)
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  status: AuthStatus;
  isLoading: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    // 1. Set up auth listener FIRST (as per Supabase docs)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      setStatus(newSession ? 'authenticated' : 'unauthenticated');
    });

    // 2. Then get current session
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setStatus(currentSession ? 'authenticated' : 'unauthenticated');
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) throw error;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'local' });
    setUser(null);
    setSession(null);
    setStatus('unauthenticated');
    // Clear app-specific caches
    try {
      localStorage.removeItem('mining_session_token');
      localStorage.removeItem('auth_user_cache_v1');
    } catch {}
  }, []);

  const refreshSession = useCallback(async () => {
    const { data: { session: s } } = await supabase.auth.getSession();
    setSession(s);
    setUser(s?.user ?? null);
    setStatus(s ? 'authenticated' : 'unauthenticated');
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      session,
      status,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated',
      userId: user?.id ?? null,
      loginWithGoogle,
      logout,
      refreshSession,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
