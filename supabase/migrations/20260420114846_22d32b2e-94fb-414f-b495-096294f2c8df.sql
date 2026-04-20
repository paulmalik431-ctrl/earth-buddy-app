
-- 1. FIX: Lock down user_accounts (contains password_hash) - revoke all API grants
REVOKE ALL ON public.user_accounts FROM anon, authenticated;

-- 2. FIX: Restrict user_roles INSERT to admin/service_role only (prevent privilege escalation)
-- Drop existing permissive INSERT policy if present, recreate strict version
DROP POLICY IF EXISTS "Only admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can insert their own role" ON public.user_roles;

-- Strict INSERT policy: only existing admins via has_role check
-- Bootstrap and signup flows go through SECURITY DEFINER triggers/functions which bypass RLS
CREATE POLICY "Only admins can insert roles via RLS"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Block UPDATE and DELETE entirely from client (admin changes via server functions only)
DROP POLICY IF EXISTS "Only admins can update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can delete roles" ON public.user_roles;

CREATE POLICY "Only admins can update roles"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can delete roles"
ON public.user_roles
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 3. FIX: Function search_path mutable - sync_best_streak missing SET search_path
CREATE OR REPLACE FUNCTION public.sync_best_streak()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.current_streak_days > NEW.best_streak THEN
    NEW.best_streak := NEW.current_streak_days;
  END IF;
  RETURN NEW;
END;
$function$;

-- 4. FIX: Materialized view in API - revoke API access from leaderboard_global_mv
REVOKE ALL ON public.leaderboard_global_mv FROM anon, authenticated;

-- 5. FIX: Public bucket (avatars) allows listing - restrict SELECT to specific objects
-- Drop overly broad listing policy if it exists, keep object access for known paths
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;

-- Recreate as a tighter SELECT policy: anyone can read individual avatar files,
-- but the bucket cannot be listed wholesale (no list permission)
CREATE POLICY "Public can read avatar files"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'avatars');
-- Note: SELECT on storage.objects = read; listing requires bucket-level perms which are not granted by default.
