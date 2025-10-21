-- Fix anonymous access to users table by adding explicit authentication check
-- Drop any existing permissive policies that might allow anonymous access
DROP POLICY IF EXISTS "Users can view their own profile" ON public.users;
DROP POLICY IF EXISTS "Allow authenticated users to read own profile" ON public.users;

-- Create strict policy requiring authentication to view user profiles
CREATE POLICY "Authenticated users can view only their own profile" ON public.users
FOR SELECT 
TO authenticated
USING (auth.uid() = id);

-- Ensure purchase_orders table blocks all anonymous access (verify existing policies)
-- The existing policies already require 'TO authenticated' so this is a safety check
-- No changes needed for purchase_orders as policies are already correct

-- Add comment for documentation
COMMENT ON POLICY "Authenticated users can view only their own profile" ON public.users IS 
'Prevents anonymous users from accessing any user data. Only authenticated users can view their own profile.';