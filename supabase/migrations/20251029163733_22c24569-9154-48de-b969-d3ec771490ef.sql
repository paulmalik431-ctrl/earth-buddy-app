-- Fix RLS policies for users table to explicitly block anonymous access
-- Drop existing policies and recreate with explicit anonymous blocking
DROP POLICY IF EXISTS "Authenticated users can view only their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;

-- Explicitly block all anonymous access to users table
CREATE POLICY "Block anonymous access to users"
ON public.users
FOR ALL
TO anon
USING (false);

-- Allow authenticated users to view only their own profile
CREATE POLICY "Authenticated users can view only their own profile"
ON public.users
FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Allow authenticated users to insert their own profile
CREATE POLICY "Users can insert their own profile"
ON public.users
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Allow authenticated users to update their own profile
CREATE POLICY "Users can update their own profile"
ON public.users
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Fix RLS policies for purchase_orders to prevent anonymous access
-- Drop existing SELECT policy and recreate with better protection
DROP POLICY IF EXISTS "Users can view their own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Allow anonymous registrations" ON public.purchase_orders;

-- Block all anonymous SELECT access to purchase_orders
CREATE POLICY "Block anonymous viewing of purchase orders"
ON public.purchase_orders
FOR SELECT
TO anon
USING (false);

-- Allow authenticated users to view only their own purchase orders (excluding orphaned orders)
CREATE POLICY "Users can view their own purchase orders"
ON public.purchase_orders
FOR SELECT
TO authenticated
USING (
  auth.uid() IS NOT NULL 
  AND user_id IS NOT NULL 
  AND auth.uid() = user_id
);

-- Allow anonymous INSERT only for initial registration (before user_id is set)
-- This is restricted and should be followed by an UPDATE to set user_id
CREATE POLICY "Allow anonymous purchase order creation"
ON public.purchase_orders
FOR INSERT
TO anon
WITH CHECK (user_id IS NULL);

-- Allow authenticated users to insert their own purchase orders
CREATE POLICY "Allow authenticated purchase order creation"
ON public.purchase_orders
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);