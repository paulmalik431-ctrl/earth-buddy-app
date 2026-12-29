import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAuthRetryableFetchError, Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { AUTH_STORAGE_KEY, supabase } from '@/lib/supabase';

type AuthState = { session: Session | null; loading: boolean };

const AuthContext = createContext<AuthState>({ session: null, loading: true });

/** The session saved on the phone, read directly, so a failed network refresh never looks like a sign-out. */
async function savedSession(): Promise<Session | null> {
  try {
    const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s?.refresh_token && s?.user?.id ? s : null;
  } catch {
    return null;
  }
}

/**
 * Keeps people signed in until they sign out (or their account is gone).
 * When the app opens with an expired access token and the network is slow or
 * down, Supabase cannot refresh it and getSession() reports no session, even
 * though the saved session is intact. Treating that as signed out sent people
 * back to the sign-in screen. Instead we keep the saved session and retry the
 * refresh until the network is back.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });
  const retry = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attempt = useRef(0);

  useEffect(() => {
    let alive = true;

    const scheduleRetry = () => {
      if (retry.current) return;
      const delay = Math.min(30000, 2000 * 2 ** attempt.current++);
      retry.current = setTimeout(() => {
        retry.current = null;
        void restore();
      }, delay);
    };

    const restore = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!alive) return;
      if (data.session) {
        attempt.current = 0;
        setState({ session: data.session, loading: false });
        return;
      }
      const saved = await savedSession();
      if (!alive) return;
      if (saved && (!error || isAuthRetryableFetchError(error))) {
        // Offline or a dropped connection: stay signed in and try again shortly.
        setState({ session: saved, loading: false });
        scheduleRetry();
        return;
      }
      setState({ session: null, loading: false });
    };

    void restore();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (session) {
        attempt.current = 0;
        setState({ session, loading: false });
      } else if (event === 'SIGNED_OUT') {
        // Explicit sign-out, account deletion, or a refresh token the server rejected.
        setState({ session: null, loading: false });
      }
      // Any other event without a session (e.g. INITIAL_SESSION while offline) is
      // handled by restore(), which keeps the saved session.
    });

    const appState = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        attempt.current = 0;
        if (retry.current) clearTimeout(retry.current);
        retry.current = null;
        void restore();
      }
    });

    return () => {
      alive = false;
      if (retry.current) clearTimeout(retry.current);
      sub.subscription.unsubscribe();
      appState.remove();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const useUserId = () => useAuth().session?.user.id ?? null;
