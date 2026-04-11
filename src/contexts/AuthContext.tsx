/**
 * AuthContext — Single source of truth for authentication state.
 * 
 * ARCHITECTURE:
 * - Wraps entire app; provides user/session/loading to all components
 * - Uses supabase.auth.getSession() on mount (single call)
 * - Listens to onAuthStateChange for login/logout/token refresh
 * - Exposes loginWithGoogle() and logout() helpers
 * - Three states: loading → authenticated | unauthenticated
 * - On logout: clears ALL user-specific local state via userIsolation
 * - On login: detects user switch and clears stale state
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import { clearAllUserState, detectAndHandleUserSwitch, setLastActiveUserId } from '@/lib/userIsolation';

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
  const lastSessionTokenRef = useRef<string | null>(null);
  const lastUserIdRef = useRef<string | null>(null);

  const handleNewSession = useCallback((newSession: Session | null) => {
    const nextUserId = newSession?.user?.id ?? null;
    const nextToken = newSession?.access_token ?? null;

    if (lastSessionTokenRef.current === nextToken && lastUserIdRef.current === nextUserId) {
      return;
    }

    lastSessionTokenRef.current = nextToken;
    lastUserIdRef.current = nextUserId;

    setSession(newSession);
    setUser(newSession?.user ?? null);
    setStatus(newSession ? 'authenticated' : 'unauthenticated');

    // Handle user isolation on login
    if (nextUserId) {
      const switched = detectAndHandleUserSwitch(nextUserId);
      if (!switched) {
        // Same user, just update the marker
        setLastActiveUserId(nextUserId);
      }
    }
  }, []);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    let isMounted = true;

    // 1. Set up a single auth listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!isMounted) return;
      if (event === 'INITIAL_SESSION') return;
      handleNewSession(newSession);
    });

    // 2. Resolve initial session once and use that as the auth boot source of truth
    supabase.auth.getSession()
      .then(({ data: { session: currentSession } }) => {
        if (!isMounted) return;
        handleNewSession(currentSession);
      })
      .catch(() => {
        if (!isMounted) return;
        handleNewSession(null);
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [handleNewSession]);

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
    // 1. Clear ALL user-specific local state FIRST
    clearAllUserState();

    // 2. Reset React state
    setUser(null);
    setSession(null);
    setStatus('unauthenticated');

    // 3. Sign out from Supabase (clears auth tokens)
    await supabase.auth.signOut({ scope: 'local' });
  }, []);

  const refreshSession = useCallback(async () => {
    const { data: { session: s } } = await supabase.auth.getSession();
    handleNewSession(s);
  }, [handleNewSession]);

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
