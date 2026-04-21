
-- Lock down legacy 'users' table to prevent users from setting arbitrary
-- sensitive fields (wallet_address, email, phone, referral_code, referred_by).
-- All legitimate writes happen via service_role in edge functions (which bypass RLS).

-- Drop any existing permissive policies
DROP POLICY IF EXISTS "Users can insert their own user row" ON public.users;
DROP POLICY IF EXISTS "Users can update their own user row" ON public.users;
DROP POLICY IF EXISTS "Users can view their own user row" ON public.users;
DROP POLICY IF EXISTS "Users can insert own row" ON public.users;
DROP POLICY IF EXISTS "Users can update own row" ON public.users;
DROP POLICY IF EXISTS "Users can view own row" ON public.users;

-- Ensure RLS is enabled
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow users to view only their own row (read-only)
CREATE POLICY "Users can view own row"
ON public.users
FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Block all client-side INSERT (legitimate inserts use service_role)
CREATE POLICY "Block client insert to users"
ON public.users
FOR INSERT
TO authenticated, anon
WITH CHECK (false);

-- Block all client-side UPDATE (prevents wallet_address tampering, etc.)
CREATE POLICY "Block client update to users"
ON public.users
FOR UPDATE
TO authenticated, anon
USING (false)
WITH CHECK (false);

-- Block all client-side DELETE
CREATE POLICY "Block client delete to users"
ON public.users
FOR DELETE
TO authenticated, anon
USING (false);
