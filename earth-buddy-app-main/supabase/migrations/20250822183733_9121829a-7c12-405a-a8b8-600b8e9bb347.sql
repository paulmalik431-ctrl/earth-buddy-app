-- Security fix: Strengthen RLS protection for purchase_orders table
-- Fix nullable user_id and enhance policies to prevent financial data exposure

-- First, update any existing records with null user_id to prevent constraint violations
-- Note: In production, you'd want to handle this more carefully
UPDATE public.purchase_orders 
SET user_id = auth.uid() 
WHERE user_id IS NULL AND auth.uid() IS NOT NULL;

-- Make user_id NOT NULL to prevent security gaps
ALTER TABLE public.purchase_orders 
ALTER COLUMN user_id SET NOT NULL;

-- Add constraint to ensure user_id always matches the authenticated user on insert/update
ALTER TABLE public.purchase_orders 
ADD CONSTRAINT check_user_id_matches_auth 
CHECK (user_id = auth.uid());

-- Drop existing policies to recreate them with stronger security
DROP POLICY IF EXISTS "Users can create their own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can update their own purchase orders" ON public.purchase_orders;  
DROP POLICY IF EXISTS "Users can view their own purchase orders" ON public.purchase_orders;

-- Create more restrictive SELECT policy
CREATE POLICY "Users can view only their own purchase orders" ON public.purchase_orders
FOR SELECT 
TO authenticated
USING (
  auth.uid() = user_id AND user_id IS NOT NULL
);

-- Create restrictive INSERT policy
CREATE POLICY "Users can create only their own purchase orders" ON public.purchase_orders
FOR INSERT 
TO authenticated
WITH CHECK (
  auth.uid() = user_id AND 
  user_id IS NOT NULL AND
  auth.uid() IS NOT NULL
);

-- Create restrictive UPDATE policy  
CREATE POLICY "Users can update only their own purchase orders" ON public.purchase_orders
FOR UPDATE 
TO authenticated
USING (
  auth.uid() = user_id AND user_id IS NOT NULL
) 
WITH CHECK (
  auth.uid() = user_id AND 
  user_id IS NOT NULL AND
  auth.uid() IS NOT NULL
);

-- Explicitly deny DELETE operations for financial records (audit trail)
CREATE POLICY "Prevent deletion of purchase orders" ON public.purchase_orders
FOR DELETE 
TO authenticated
USING (false);

-- Add index for better performance on user_id queries
CREATE INDEX IF NOT EXISTS idx_purchase_orders_user_id ON public.purchase_orders(user_id);

-- Create a function to validate purchase order access (extra security layer)
CREATE OR REPLACE FUNCTION public.validate_purchase_order_access(order_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT auth.uid() IS NOT NULL AND auth.uid() = order_user_id;
$$;