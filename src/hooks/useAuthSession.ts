/**
 * useAuthSession - Backward-compatible wrapper around AuthContext.
 * All components that previously used this hook continue to work unchanged.
 */

import { useAuth } from '@/contexts/AuthContext';

export function useAuthSession() {
  const auth = useAuth();
  return {
    user: auth.user,
    session: auth.session,
    isLoading: auth.isLoading,
    isAuthenticated: auth.isAuthenticated,
    userId: auth.userId,
    refreshSession: auth.refreshSession,
  };
}

/**
 * Get cached user synchronously (for non-hook contexts)
 */
export function getCachedUser() {
  return null; // Deprecated — use useAuth() hook instead
}

/**
 * Get user with initialization (for use in callbacks)
 */
export async function getAuthUser() {
  const { data: { session } } = await (await import('@/integrations/supabase/client')).supabase.auth.getSession();
  return session?.user ?? null;
}
