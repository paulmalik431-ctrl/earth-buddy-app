-- 1. Remove overly broad partner_stations SELECT for all authenticated users
DROP POLICY IF EXISTS "Authenticated can view active stations safe columns" ON public.partner_stations;

-- Owners and admins already have SELECT policies; general users should use partner_stations_public view

-- 2. Add admin SELECT policy for purchase_orders so admins can manage orders (including anonymous ones)
CREATE POLICY "Admins can view all purchase orders"
ON public.purchase_orders
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. Allow admins to update purchase orders for fulfillment
CREATE POLICY "Admins can update all purchase orders"
ON public.purchase_orders
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));