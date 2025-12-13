import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook to check if the current user has admin privileges.
 * 
 * SECURITY NOTE: This client-side check is used for UI gating only (showing/hiding admin UI).
 * The actual security is enforced by:
 * 1. RLS policies on admin tables (user_roles, admin_actions) that use has_role() function
 * 2. Database-level checks that prevent non-admins from modifying protected data
 * 3. Edge functions should also verify admin status server-side using the shared adminCheck utility
 * 
 * Never rely solely on this hook for security - RLS policies are the primary security boundary.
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
