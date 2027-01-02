import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// Same Supabase project as the current app, so every existing account,
// balance and streak carries over. The publishable (anon) key is safe in the
// client: row-level security decides what each user can read and write.
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://wihlzxhvqjjacictzzjb.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpaGx6eGh2cWpqYWNpY3R6empiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTk3NzAsImV4cCI6MjA2ODIzNTc3MH0.9GncxRl-8V2piMSnxgTS5XOMJn5Q5dIknGNWiUAdhco';

/** Where supabase-js saves the session on the phone (its default key for this project). */
export const AUTH_STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});

// Refresh tokens only while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Reads the error message an Edge Function sent back, if any. */
export async function functionErrorMessage(error: unknown): Promise<string> {
  const anyErr = error as { context?: Response; message?: string };
  try {
    if (anyErr?.context && typeof anyErr.context.json === 'function') {
      const body = await anyErr.context.json();
      if (body?.error) return String(body.error);
    }
  } catch {
    /* fall through */
  }
  return anyErr?.message ?? 'Something went wrong';
}
