import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook to check if the current user has admin privileges.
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
export const useAdminCheck = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsAdmin(false);
        setIsLoading(false);
        return;
      }

      // Uses RLS-protected query - only returns data if user actually has admin role
      // This is safe because user_roles table has RLS: "Users can view their own roles"
      const { data: roles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .maybeSingle();

      setIsAdmin(!!roles);
    } catch (error) {
      console.error('Error checking admin status:', error);
      setIsAdmin(false);
    } finally {
      setIsLoading(false);
    }
  };

  return { isAdmin, isLoading, checkAdminStatus };
};
