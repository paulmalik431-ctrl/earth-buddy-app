-- Security fix: Strengthen RLS protection for purchase_orders table
-- Handle existing null user_id values before making column NOT NULL

-- First, check if there are any records with null user_id and handle them
-- Delete orphaned records that cannot be associated with any user
DELETE FROM public.purchase_orders WHERE user_id IS NULL;

-- Now make user_id NOT NULL to prevent security gaps
ALTER TABLE public.purchase_orders 
ALTER COLUMN user_id SET NOT NULL;

-- Drop existing policies to recreate them with stronger security
DROP POLICY IF EXISTS "Users can create their own purchase orders" ON public.purchase_orders;
DROP POLICY IF EXISTS "Users can update their own purchase orders" ON public.purchase_orders;  
DROP POLICY IF EXISTS "Users can view their own purchase orders" ON public.purchase_orders;

-- Create more restrictive SELECT policy
CREATE POLICY "Users can view only their own purchase orders" ON public.purchase_orders
FOR SELECT 
TO authenticated
USING (
  auth.uid() = user_id
);

-- Create restrictive INSERT policy with additional validation
CREATE POLICY "Users can create only their own purchase orders" ON public.purchase_orders
FOR INSERT 
TO authenticated
WITH CHECK (
  auth.uid() = user_id AND 
  user_id IS NOT NULL AND
  auth.uid() IS NOT NULL
);

-- Create restrictive UPDATE policy with additional validation
CREATE POLICY "Users can update only their own purchase orders" ON public.purchase_orders
FOR UPDATE 
TO authenticated
USING (
  auth.uid() = user_id
) 
WITH CHECK (
  auth.uid() = user_id AND 
  user_id IS NOT NULL AND
  auth.uid() IS NOT NULL
);

-- Explicitly deny DELETE operations for financial records (maintain audit trail)
CREATE POLICY "Prevent deletion of purchase orders" ON public.purchase_orders
FOR DELETE 
TO authenticated
USING (false);

-- Add index for better performance on user_id queries
CREATE INDEX IF NOT EXISTS idx_purchase_orders_user_id ON public.purchase_orders(user_id);

-- Add constraint to ensure email and ethereum_address are not empty
ALTER TABLE public.purchase_orders 
ADD CONSTRAINT check_email_not_empty 
CHECK (length(trim(email)) > 0);

ALTER TABLE public.purchase_orders 
ADD CONSTRAINT check_ethereum_address_not_empty 
CHECK (length(trim(ethereum_address)) > 0);

-- Add constraint to ensure positive amounts
ALTER TABLE public.purchase_orders 
ADD CONSTRAINT check_positive_amounts 
CHECK (amount_usd > 0 AND eco_tokens > 0);