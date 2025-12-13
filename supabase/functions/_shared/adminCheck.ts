import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * Server-side admin verification for edge functions.
 * Uses the database has_role function to verify admin status.
 * This prevents client-side bypass of admin checks.
 */
export async function verifyAdmin(
  supabaseAdmin: SupabaseClient,
  userId: string
): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin.rpc('has_role', {
      _user_id: userId,
      _role: 'admin'
    });

    if (error) {
      console.error('Error verifying admin status:', error);
      return false;
    }

    return data === true;
  } catch (error) {
    console.error('Exception verifying admin status:', error);
    return false;
  }
}

/**
 * Returns a 403 Forbidden response for non-admin users
 */
export function forbiddenResponse(corsHeaders: Record<string, string>) {
  return new Response(
    JSON.stringify({ error: 'Forbidden - Admin access required' }),
    { 
      status: 403, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    }
  );
}
