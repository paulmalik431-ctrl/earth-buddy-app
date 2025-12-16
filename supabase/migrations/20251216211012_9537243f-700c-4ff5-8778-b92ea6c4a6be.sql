-- Fix Critical Security Issue: Prevent password_hash from being returned in SELECT queries
-- The user_accounts table should ONLY be accessed through SECURITY DEFINER functions

-- Drop the existing SELECT policy that exposes password_hash
DROP POLICY IF EXISTS "Users can view their own account" ON public.user_accounts;

-- Create a restrictive policy that blocks direct SELECT access to user_accounts
-- All authentication MUST go through the secure authenticate_user() and register_user() functions
CREATE POLICY "Block direct SELECT access to user_accounts"
ON public.user_accounts
FOR SELECT
USING (false);

-- Add comment explaining the security model
COMMENT ON TABLE public.user_accounts IS 'User authentication table. Direct SELECT access is blocked to protect password hashes. Use authenticate_user() and register_user() functions instead.';

-- Enable leaked password protection recommendation (note: this is done in Supabase dashboard)
-- This migration handles the database-level fix