/**
 * useAuthSession - Centralized, cached auth session hook
 * 
 * PROBLEM SOLVED: Multiple components were each calling supabase.auth.getUser()
 * independently, causing 7+ redundant network requests on page load.
 * 
 * SOLUTION: Single cached session that all components share. 
 * Uses localStorage for instant hydration + background refresh.
 * 
 * FIX: onAuthStateChange is now module-level (registered once globally),
 * preventing duplicate listeners when multiple components mount.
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
let authListenerRegistered = false;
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

function updateCache(user: User | null) {
  if (user) {
    try {
      localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify({
        user,
        expiry: Date.now() + 5 * 60 * 1000
      }));
    } catch { /* ignore */ }
  } else {
    localStorage.removeItem(AUTH_CACHE_KEY);
  }
}

// Register auth state change listener ONCE globally (not per-component)
function ensureAuthListener() {
  if (authListenerRegistered) return;
  authListenerRegistered = true;

  supabase.auth.onAuthStateChange((_event, session) => {
    cachedSession = session;
    cachedUser = session?.user ?? null;
    updateCache(cachedUser);
    notifyListeners({ user: cachedUser, session: cachedSession, isLoading: false });
  });
}

// Initialize auth state (runs once across all instances)
async function initializeAuth(): Promise<void> {
  if (initPromise) return initPromise;
  
  isInitializing = true;
  
  initPromise = (async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      cachedSession = session;
      cachedUser = session?.user ?? null;
      updateCache(cachedUser);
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
    
    // Register global auth listener (idempotent)
    ensureAuthListener();
    
    // Subscribe to state changes from this hook instance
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
      setState(prev => prev.isLoading ? { ...prev, isLoading: false } : prev);
    }
    
    return () => {
      mountedRef.current = false;
      listeners.delete(listener);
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
