/**
 * useAuthSession - Centralized, cached auth session hook
 * 
 * PROBLEM SOLVED: Multiple components were each calling supabase.auth.getUser()
 * independently, causing 7+ redundant network requests on page load.
 * 
 * SOLUTION: Single cached session that all components share. 
 * Uses localStorage for instant hydration + background refresh.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
}

// Module-level cache - shared across all hook instances
let cachedUser: User | null = null;
let cachedSession: Session | null = null;
let isInitializing = false;
let initPromise: Promise<void> | null = null;
const listeners = new Set<(state: AuthState) => void>();

const AUTH_CACHE_KEY = 'auth_user_cache_v1';

// Try to restore from localStorage on module load
try {
  const cached = localStorage.getItem(AUTH_CACHE_KEY);
  if (cached) {
    const parsed = JSON.parse(cached);
    if (parsed.expiry > Date.now()) {
      cachedUser = parsed.user;
    } else {
      localStorage.removeItem(AUTH_CACHE_KEY);
    }
  }
} catch { /* ignore */ }

// Notify all listeners of state change
function notifyListeners(state: AuthState) {
  listeners.forEach(listener => listener(state));
}

// Initialize auth state (runs once across all instances)
async function initializeAuth(): Promise<void> {
  if (initPromise) return initPromise;
  
  isInitializing = true;
  
  initPromise = (async () => {
    try {
      // Use getSession which is faster than getUser for initial check
      const { data: { session } } = await supabase.auth.getSession();
      
      cachedSession = session;
      cachedUser = session?.user ?? null;
      
      // Cache user for 5 minutes
      if (cachedUser) {
        try {
          localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify({
            user: cachedUser,
            expiry: Date.now() + 5 * 60 * 1000
          }));
        } catch { /* ignore */ }
      }
      
      notifyListeners({ user: cachedUser, session: cachedSession, isLoading: false });
    } catch (error) {
      console.error('[AuthSession] Init error:', error);
      notifyListeners({ user: null, session: null, isLoading: false });
    } finally {
      isInitializing = false;
    }
  })();
  
  return initPromise;
}

/**
 * Centralized auth session hook - prevents duplicate auth calls
 */
export function useAuthSession() {
  const [state, setState] = useState<AuthState>({
    user: cachedUser,
    session: cachedSession,
    isLoading: !cachedUser && !initPromise,
  });
  
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    
    // Subscribe to state changes
    const listener = (newState: AuthState) => {
      if (mountedRef.current) {
        setState(newState);
      }
    };
    listeners.add(listener);
    
    // Initialize if not already done
    if (!cachedUser && !isInitializing) {
      initializeAuth();
    } else if (cachedUser) {
      // Already have cached user, not loading
      setState(prev => prev.isLoading ? { ...prev, isLoading: false } : prev);
    }
    
    // Listen for auth state changes (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      cachedSession = session;
      cachedUser = session?.user ?? null;
      
      // Update cache
      if (cachedUser) {
        try {
          localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify({
            user: cachedUser,
            expiry: Date.now() + 5 * 60 * 1000
          }));
        } catch { /* ignore */ }
      } else {
        localStorage.removeItem(AUTH_CACHE_KEY);
      }
      
      notifyListeners({ user: cachedUser, session: cachedSession, isLoading: false });
    });
    
    return () => {
      mountedRef.current = false;
      listeners.delete(listener);
      subscription.unsubscribe();
    };
  }, []);

  const refreshSession = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    cachedSession = session;
    cachedUser = session?.user ?? null;
    notifyListeners({ user: cachedUser, session: cachedSession, isLoading: false });
  }, []);

  return {
    user: state.user,
    session: state.session,
    isLoading: state.isLoading,
    isAuthenticated: !!state.user,
    userId: state.user?.id ?? null,
    refreshSession,
  };
}

/**
 * Get cached user synchronously (for non-hook contexts)
 * Returns null if not yet initialized
 */
export function getCachedUser(): User | null {
  return cachedUser;
}

/**
 * Get user with initialization (for use in callbacks)
 */
export async function getAuthUser(): Promise<User | null> {
  if (cachedUser) return cachedUser;
  await initializeAuth();
  return cachedUser;
}
