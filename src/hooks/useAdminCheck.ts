import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthSession } from '@/hooks/useAuthSession';

/**
 * Hook to check if the current user has admin privileges.
 * Uses centralized auth to prevent duplicate network calls.
 * 
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║  SECURITY ARCHITECTURE - READ CAREFULLY                                       ║
 * ╠══════════════════════════════════════════════════════════════════════════════╣
 * ║  This client-side check is for UI GATING ONLY (showing/hiding admin UI).     ║
 * ║  It should NEVER be the sole security mechanism for admin operations.        ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 * 
 * SECURITY ENFORCEMENT LAYERS:
 * 
 * 1. DATABASE RLS POLICIES (PRIMARY SECURITY BOUNDARY):
 *    - user_roles table: Only admins can INSERT/UPDATE/DELETE roles
 *    - admin_actions table: Only admins can INSERT/SELECT
 *    - withdrawals table: Only admins can UPDATE
 *    - All use has_role(auth.uid(), 'admin'::app_role) function
 * 
 * 2. SERVER-SIDE VERIFICATION (for Edge Functions):
 *    - Use the shared utility: supabase/functions/_shared/adminCheck.ts
 *    - Call verifyAdmin(supabaseAdmin, userId) before admin operations
 *    - Returns 403 Forbidden for non-admins
 * 
 * 3. CLIENT-SIDE UI GATING (this hook):
 *    - Only for user experience (hiding admin buttons/pages)
 *    - Queries RLS-protected user_roles table
 *    - An attacker bypassing this still cannot modify data due to RLS
 * 
 * WHY THIS IS SECURE:
 * - Even if a user bypasses this hook, they cannot INSERT into user_roles
 *   (RLS policy: has_role(auth.uid(), 'admin'::app_role) for INSERT)
 * - Admin API calls through edge functions verify admin status server-side
 * - All admin database operations are protected by RLS policies
 */
const ADMIN_CACHE_KEY = 'user_is_admin';
const ADMIN_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export const useAdminCheck = () => {
  // Use centralized auth session
  const { userId, isAuthenticated, isLoading: authLoading } = useAuthSession();
  const cacheKey = useMemo(() => (userId ? `${ADMIN_CACHE_KEY}_${userId}` : null), [userId]);
  
  // Check localStorage cache first for instant result
  const getCachedAdmin = (key: string | null): boolean | null => {
    if (!key) return null;

    try {
      const cached = localStorage.getItem(key);
      if (cached) {
        const { value, expiry } = JSON.parse(cached);
        if (Date.now() < expiry) return value;
        localStorage.removeItem(key);
      }
    } catch { /* ignore */ }
    return null;
  };

  const cachedValue = useMemo(() => getCachedAdmin(cacheKey), [cacheKey]);
  const [isAdmin, setIsAdmin] = useState(cachedValue ?? false);
  const [isLoading, setIsLoading] = useState(Boolean(userId) && cachedValue === null);

  useEffect(() => {
    if (!userId) {
      setIsAdmin(false);
      setIsLoading(false);
      return;
    }

    setIsAdmin(cachedValue ?? false);
    setIsLoading(cachedValue === null);
  }, [cachedValue, userId]);

  const checkAdminStatus = async () => {
    if (!userId) {
      setIsAdmin(false);
      setIsLoading(false);
      return;
    }

    try {
      // Server-side admin verification (still used only for UI gating)
      const { data, error: adminError } = await supabase.functions.invoke('admin-status', {
        body: {},
      });

      if (adminError) throw adminError;

      const adminStatus = Boolean((data as any)?.isAdmin);
      setIsAdmin(adminStatus);
      
      // Cache the result
      try {
        if (cacheKey) {
          localStorage.setItem(cacheKey, JSON.stringify({
            value: adminStatus,
            expiry: Date.now() + ADMIN_CACHE_TTL
          }));
        }
      } catch { /* ignore */ }
    } catch (error) {
      console.error('Error checking admin status:', error);
      setIsAdmin(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // If we have a cached value, skip the API call initially
    if (cachedValue !== null) {
      setIsLoading(false);
      return;
    }
    
    // Wait for auth to be ready, then defer admin check
    if (authLoading) return;
    if (!isAuthenticated) {
      setIsAdmin(false);
      setIsLoading(false);
      return;
    }
    
    const timer = setTimeout(checkAdminStatus, 1500);
    return () => clearTimeout(timer);
  }, [authLoading, cachedValue, isAuthenticated, userId]);

  return { isAdmin, isLoading, checkAdminStatus };
};
