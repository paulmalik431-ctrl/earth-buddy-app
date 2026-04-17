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

  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      // Reset all cached user data immediately on logout / user switch
      try {
        const keys = Object.keys(localStorage).filter(k =>
          k.startsWith('eco_cache_') ||
          k.startsWith('mining_') ||
          k.startsWith('onesignal_')
        );
        keys.forEach(k => localStorage.removeItem(k));
      } catch {}
    }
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
 * Sign in with Google via Median's native Google Sign In bridge.
 * Handles multiple bridge variations and logs diagnostic info.
 */
export const loginWithGoogle = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const median = (window as any).median;

    // Log what's available for debugging
    console.log('[Google] Median bridge:', {
      hasMedian: !!median,
      hasGoogle: !!median?.google,
      googleKeys: median?.google ? Object.keys(median.google) : [],
      hasLogin: !!median?.google?.login,
      hasSignIn: !!median?.google?.signIn,
    });

    // Check if bridge is available at all
    if (!median) {
      reject(new Error('Not running in Median app'));
      return;
    }
    if (!median.google) {
      reject(new Error('Google plugin not enabled in Median'));
      return;
    }

    // Try method 1: median.google.login with callback
    if (median.google.login) {
      // Set global callback first
      (window as any).median_google_sign_in_callback = async (data: any) => {
        delete (window as any).median_google_sign_in_callback;
        console.log('[Google] Callback data:', JSON.stringify(data));

        if (data?.error) {
          reject(new Error(data.error));
          return;
        }

        const idToken = data?.id_token || data?.idToken ||
                        data?.credential || data?.token;

        if (!idToken) {
          reject(new Error('No ID token in response: ' +
                           JSON.stringify(data)));
          return;
        }

        try {
          const { error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: idToken,
          });
          if (error) reject(error);
          else resolve();
        } catch (err) {
          reject(err);
        }
      };

      try {
        median.google.login();
      } catch (e) {
        console.error('[Google] login() threw:', e);
        reject(e);
      }
      return;
    }

    // Try method 2: median.google.signIn
    if (median.google.signIn) {
      median.google.signIn((data: any) => {
        console.log('[Google] signIn callback:', JSON.stringify(data));
        const idToken = data?.id_token || data?.idToken || data?.token;
        if (!idToken) {
          reject(new Error('No token: ' + JSON.stringify(data)));
          return;
        }
        supabase.auth.signInWithIdToken({ provider: 'google', token: idToken })
          .then(({ error }) => error ? reject(error) : resolve())
          .catch(reject);
      });
      return;
    }

    reject(new Error('No Google Sign In method found. Keys: ' +
                     Object.keys(median.google).join(', ')));
  });
};

/**
 * Get user with initialization (for use in callbacks)
 */
export async function getAuthUser(): Promise<User | null> {
  if (cachedUser) return cachedUser;
  await initializeAuth();
  return cachedUser;
}
