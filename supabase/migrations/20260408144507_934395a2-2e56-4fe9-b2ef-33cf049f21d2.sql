
-- 1. Fix transactions INSERT policy: restrict to own user_id
DROP POLICY IF EXISTS "System can insert transactions" ON public.transactions;
CREATE POLICY "Users can insert their own transactions"
ON public.transactions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 2. Harden user_roles: add BEFORE INSERT trigger to prevent privilege escalation
-- Only service_role (edge functions) or existing admins can insert roles
CREATE OR REPLACE FUNCTION public.enforce_role_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Allow if called by the handle_new_user_role trigger (session user is service role)
  -- Or if the current authenticated user is an admin
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;
  
  IF has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  
  RAISE EXCEPTION 'Only admins or system processes can assign roles';
END;
$$;

CREATE TRIGGER enforce_role_assignment_trigger
BEFORE INSERT ON public.user_roles
FOR EACH ROW
EXECUTE FUNCTION public.enforce_role_assignment();

-- 3. Restrict leaderboard_current SELECT to authenticated users
DROP POLICY IF EXISTS "Users can view all current leaderboard entries" ON public.leaderboard_current;
CREATE POLICY "Authenticated users can view leaderboard"
ON public.leaderboard_current FOR SELECT
TO authenticated
USING (true);

-- 4. Add UPDATE and DELETE policies for payment-proofs storage bucket
CREATE POLICY "Users can update their own payment proofs"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'payment-proofs' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own payment proofs"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'payment-proofs' AND (auth.uid())::text = (storage.foldername(name))[1]);
