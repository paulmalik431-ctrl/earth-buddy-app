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
import { clearAllUserScopedCache } from '@/lib/cache';
import type { User, Session } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  /**
   * True only after the server has confirmed the session at least once
   * (via getSession or onAuthStateChange). The hydrated-from-localStorage
   * state has confirmedSession=false so that UI can avoid rendering
   * stale per-user content before the server responds.
   */
  confirmedSession: boolean;
}

// Module-level cache - shared across all hook instances
let cachedUser: User | null = null;
let cachedSession: Session | null = null;
let isInitializing = false;
let initPromise: Promise<void> | null = null;
let authListenerRegistered = false;
const listeners = new Set<(state: AuthState) => void>();

const AUTH_CACHE_KEY = 'auth_user_cache_v1';

// Pre-resolve session synchronously from localStorage before React renders.
// Supabase stores the session under 'sb-[projectRef]-auth-token'. Reading it
// directly means returning users render authenticated on the first tick with
// zero network calls. The auth listener still corrects state if the token is
// stale or invalid.
function getPersistedSupabaseSession(): Session | null {
  try {
    const projectRef = 'wihlzxhvqjjacictzzjb';
    const raw = localStorage.getItem(`sb-${projectRef}-auth-token`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const expiresAt = parsed?.expires_at;
    if (expiresAt && expiresAt * 1000 < Date.now()) return null;
    return parsed as Session;
  } catch {
    return null;
  }
}

// Try to restore from localStorage on module load
try {
  const persisted = getPersistedSupabaseSession();
  if (persisted) {
    cachedSession = persisted;
    cachedUser = persisted.user ?? null;
  } else {
    const cached = localStorage.getItem(AUTH_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.expiry > Date.now()) {
        cachedUser = parsed.user;
      } else {
        localStorage.removeItem(AUTH_CACHE_KEY);
      }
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

  let prevUserId: string | null = cachedUser?.id ?? null;

  supabase.auth.onAuthStateChange((_event, session) => {
    const nextUserId = session?.user?.id ?? null;
    const userChanged = prevUserId !== nextUserId;

    // On logout OR user switch, wipe all user-scoped caches.
    // Lazy-imported to avoid a circular dep at module load time.
    if (userChanged) {
      try { clearAllUserScopedCache(); } catch {}
    }

    prevUserId = nextUserId;
    cachedSession = session;
    cachedUser = session?.user ?? null;
    updateCache(cachedUser);
    notifyListeners({ user: cachedUser, session: cachedSession, isLoading: false, confirmedSession: true });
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
      notifyListeners({ user: cachedUser, session: cachedSession, isLoading: false, confirmedSession: true });
    } catch (error) {
      console.error('[AuthSession] Init error:', error);
      notifyListeners({ user: null, session: null, isLoading: false, confirmedSession: true });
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
    confirmedSession: false,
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
      // Still kick a server confirm in the background to flip confirmedSession.
      if (!isInitializing) initializeAuth();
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
    notifyListeners({ user: cachedUser, session: cachedSession, isLoading: false, confirmedSession: true });
  }, []);

  return {
    user: state.user,
    session: state.session,
    isLoading: state.isLoading,
    isAuthenticated: !!state.user,
    userId: state.user?.id ?? null,
    confirmedSession: state.confirmedSession,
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
