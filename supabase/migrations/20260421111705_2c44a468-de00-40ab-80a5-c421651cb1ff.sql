
-- 1) Drop legacy user_accounts table and related functions (credentials should live in Supabase Auth only)
DROP FUNCTION IF EXISTS public.authenticate_user(text, text);
DROP FUNCTION IF EXISTS public.register_user(text, text, text);
DROP TABLE IF EXISTS public.user_accounts;

-- 2) Add a RESTRICTIVE policy on user_roles to block any non-admin from inserting roles for themselves
--    (defense in depth alongside enforce_role_assignment trigger and existing permissive policies).
--    Restrictive policies AND with permissive policies — both must pass.
DROP POLICY IF EXISTS "Restrict role inserts to admins only" ON public.user_roles;
CREATE POLICY "Restrict role inserts to admins only"
  ON public.user_roles
  AS RESTRICTIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Restrict role updates to admins only" ON public.user_roles;
CREATE POLICY "Restrict role updates to admins only"
  ON public.user_roles
  AS RESTRICTIVE
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Restrict role deletes to admins only" ON public.user_roles;
CREATE POLICY "Restrict role deletes to admins only"
  ON public.user_roles
  AS RESTRICTIVE
  FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
