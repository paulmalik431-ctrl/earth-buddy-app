/**
 * AUTH HELPERS - User-friendly error handling and session management
 * 
 * GOALS:
 * - Never show raw error codes to users
 * - Clean session state before new logins
 * - Timeout all network calls gracefully
 */

import { supabase } from '@/integrations/supabase/client';

// ============= TIMEOUT WRAPPER =============
/**
 * Wraps a promise with a timeout. Returns the result or throws on timeout.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage = 'Request timed out'
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const result = await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () => {
          reject(new Error(timeoutMessage));
        });
      }),
    ]);
    clearTimeout(timeoutId);
    return result;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

// ============= USER-FRIENDLY ERROR MESSAGES =============
const ERROR_MAP: Record<string, string> = {
  // Supabase auth errors
  'Invalid login credentials': 'Invalid email or password. Please try again.',
  'Email not confirmed': 'Please check your email and click the confirmation link to activate your account.',
  'email_not_confirmed': 'Please check your email and click the confirmation link to activate your account.',
  'User already registered': 'This email is already registered. Please log in instead.',
  'already registered': 'This email is already registered. Please log in instead.',
  'over_email_send_rate_limit': 'Too many attempts. Please wait a moment and try again.',
  'For security purposes': 'Too many attempts. Please wait a moment and try again.',
  'invalid_grant': 'Your session has expired. Please log in again.',
  'refresh_token_not_found': 'Your session has expired. Please log in again.',
  'invalid_refresh_token': 'Your session has expired. Please log in again.',
  'JWT expired': 'Your session has expired. Please log in again.',
  'PGRST301': 'Your session has expired. Please log in again.',
  'Account reauth failed': 'Your session has expired. Please log in again.',
  // Network errors
  'Failed to fetch': 'Unable to connect. Please check your internet connection.',
  'NetworkError': 'Unable to connect. Please check your internet connection.',
  'AbortError': 'Request timed out. Please try again.',
  'Request timed out': 'Request timed out. Please try again.',
  'fetch': 'Unable to connect. Please check your internet connection.',
  // Google auth
  'popup_closed_by_user': 'Sign in was cancelled.',
  'access_denied': 'Sign in was denied. Please try again.',
  'cancelled': 'Sign in was cancelled.',
  'provider is not enabled': 'Google sign-in is not available. Please use email instead.',
  'Provider not found': 'Google sign-in is not configured. Please use email instead.',
  'No id_token': 'Google sign-in failed. Please try again.',
  'invalid_id_token': 'Google sign-in failed. Please try again.',
  'oauth_callback': 'Sign-in failed. Please try again.',
  'requested path is invalid': 'Sign-in configuration issue. Please try email login.',
  // Password
  'password should be at least': 'Password must be at least 8 characters.',
  'Password should be at least': 'Password must be at least 8 characters.',
  // Generic
  'default': 'Something went wrong. Please try again.',
};

/**
 * Converts raw error messages to user-friendly messages.
 * Logs the real error silently for debugging.
 */
export function getUserFriendlyError(error: unknown): string {
  const rawMessage = error instanceof Error ? error.message : String(error);
  
  // Log real error for debugging (never shown to user)
  console.debug('[Auth Debug]', rawMessage);
  
  // Check for known error patterns
  for (const [pattern, friendlyMessage] of Object.entries(ERROR_MAP)) {
    if (rawMessage.includes(pattern)) {
      return friendlyMessage;
    }
  }
  
  // For truly unknown errors, return generic message
  return ERROR_MAP['default'];
}

// ============= SESSION MANAGEMENT =============
/**
 * Clears all local auth state before a new login attempt.
 * This prevents stale session interference.
 */
export async function clearAuthState(): Promise<void> {
  try {
    // Clear Supabase session
    await supabase.auth.signOut({ scope: 'local' });
  } catch (e) {
    // Ignore errors during cleanup
    console.debug('[Auth] Cleanup error (ignored):', e);
  }
  
  // Clear any cached auth data
  try {
    localStorage.removeItem('mining_session_token');
    localStorage.removeItem('supabase.auth.token');
    // Clear any other app-specific auth cache
    const keysToRemove = Object.keys(localStorage).filter(
      key => key.includes('supabase') && key.includes('auth')
    );
    keysToRemove.forEach(key => localStorage.removeItem(key));
  } catch (e) {
    console.debug('[Auth] LocalStorage cleanup error:', e);
  }
}

/**
 * Checks if the current session is valid and attempts silent refresh.
 * Returns true if session is valid, false if user needs to log in.
 * NEVER shows errors to user - handles everything silently.
 */
export async function checkAndRefreshSession(): Promise<{
  isValid: boolean;
  userId?: string;
}> {
  try {
    // Get current session with timeout
    const { data: { session }, error } = await withTimeout(
      supabase.auth.getSession(),
      5000,
      'Session check timed out'
    );
    
    if (error || !session) {
      console.debug('[Auth] No valid session found');
      await clearAuthState();
      return { isValid: false };
    }
    
    // Session exists - try to verify it's still valid
    const { data: { user }, error: userError } = await withTimeout(
      supabase.auth.getUser(),
      5000,
      'User verification timed out'
    );
    
    if (userError || !user) {
      console.debug('[Auth] Session invalid, clearing state');
      await clearAuthState();
      return { isValid: false };
    }
    
    return { isValid: true, userId: user.id };
  } catch (e) {
    // Any error = treat as invalid session, clear and redirect to login
    console.debug('[Auth] Session check failed:', e);
    await clearAuthState();
    return { isValid: false };
  }
}

// ============= LOGIN HELPERS =============
export interface LoginResult {
  success: boolean;
  error?: string;
  userId?: string;
}

/**
 * Performs email/password login with proper cleanup and error handling.
 */
export async function loginWithEmail(
  email: string,
  password: string
): Promise<LoginResult> {
  // Clear stale state first
  await clearAuthState();
  
  try {
    const { data, error } = await withTimeout(
      supabase.auth.signInWithPassword({ email, password }),
      12000,
      'Login request timed out'
    );
    
    if (error) {
      return { success: false, error: getUserFriendlyError(error) };
    }
    
    if (!data.user) {
      return { success: false, error: 'Login failed. Please try again.' };
    }
    
    return { success: true, userId: data.user.id };
  } catch (e) {
    return { success: false, error: getUserFriendlyError(e) };
  }
}

/**
 * Performs signup with proper validation and error handling.
 */
export async function signupWithEmail(
  email: string,
  password: string,
  metadata: { firstName: string; lastName: string; fullName: string; phone: string }
): Promise<LoginResult & { needsEmailConfirmation?: boolean }> {
  // Clear stale state first
  await clearAuthState();
  
  try {
    const { data, error } = await withTimeout(
      supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/home`,
          data: {
            first_name: metadata.firstName,
            last_name: metadata.lastName,
            full_name: metadata.fullName,
            phone: metadata.phone,
          },
        },
      }),
      12000,
      'Signup request timed out'
    );
    
    if (error) {
      return { success: false, error: getUserFriendlyError(error) };
    }
    
    // Check if email confirmation is required
    if (!data.session) {
      return { 
        success: true, 
        needsEmailConfirmation: true,
        userId: data.user?.id 
      };
    }
    
    return { success: true, userId: data.user?.id };
  } catch (e) {
    return { success: false, error: getUserFriendlyError(e) };
  }
}
