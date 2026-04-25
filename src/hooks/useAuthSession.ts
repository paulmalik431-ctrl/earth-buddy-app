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
    const win = window as any;
    const median = win.median;

    // Not in Median — use web OAuth redirect.
    // IMPORTANT: The following URLs MUST be added in the Supabase dashboard under
    // Authentication → URL Configuration → Redirect URLs:
    //   - https://e-coin.live/auth/callback
    //   - http://localhost:5173/auth/callback   (for local dev)
    // Site URL must be set to: https://e-coin.live
    if (!median?.google) {
      // Use skipBrowserRedirect so we control navigation ourselves and stay
      // in the same window (critical inside Median webview — keeps the app
      // in control of the OAuth return instead of opening a system browser).
      supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/auth/callback',
          skipBrowserRedirect: true,
        },
      }).then(({ data, error }) => {
        if (error) {
          reject(error);
          return;
        }
        if (data?.url) {
          // Same-window navigation — app retains control on return.
          window.location.href = data.url;
          resolve();
        } else {
          reject(new Error('No OAuth URL returned from Supabase'));
        }
      }).catch(reject);
      return;
    }

    // Median Google Sign In
    // The callback is set on window BEFORE calling login
    win.median_google_sign_in_callback = async (data: any) => {
      delete win.median_google_sign_in_callback;
      console.log('[Google] Raw callback:', JSON.stringify(data));

      if (!data || data.error) {
        reject(new Error(data?.error || 'Google Sign In failed'));
        return;
      }

      // Median can return the token in different fields
      const idToken =
        data.id_token ||
        data.idToken ||
        data.credential ||
        data.serverAuthCode ||
        data.accessToken ||
        data.token;

      if (!idToken) {
        // Log all keys to diagnose
        reject(new Error(
          'No token found. Keys received: ' +
          Object.keys(data).join(', ')
        ));
        return;
      }

      try {
        const { data: authData, error } =
          await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: idToken,
          });
        if (error) reject(error);
        else resolve();
      } catch (err) {
        reject(err);
      }
    };

    // Try all known Median Google login methods
    try {
      if (typeof median.google.login === 'function') {
        median.google.login();
      } else if (typeof median.google.signIn === 'function') {
        median.google.signIn(win.median_google_sign_in_callback);
      } else if (typeof median.google.authenticate === 'function') {
        median.google.authenticate(win.median_google_sign_in_callback);
      } else {
        delete win.median_google_sign_in_callback;
        reject(new Error(
          'No login method found. Available: ' +
          Object.keys(median.google).join(', ')
        ));
      }
    } catch (e: any) {
      delete win.median_google_sign_in_callback;
      reject(new Error('Google bridge threw: ' + e.message));
    }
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
