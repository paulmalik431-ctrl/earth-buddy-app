
-- 1. Fix user_badges: restrict SELECT to authenticated users viewing their own badges
DROP POLICY IF EXISTS "Anyone can view badges" ON public.user_badges;
DROP POLICY IF EXISTS "Public can view badges" ON public.user_badges;
DROP POLICY IF EXISTS "Badges are publicly readable" ON public.user_badges;

-- Find and replace the permissive SELECT policy
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies
    WHERE tablename = 'user_badges' AND schemaname = 'public' AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.user_badges', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "Users can view their own badges"
ON public.user_badges FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Also allow admins to view all badges
CREATE POLICY "Admins can view all badges"
ON public.user_badges FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 2. Fix user_roles: prevent non-admin self-granting
-- Drop any existing permissive INSERT policies that could allow self-grant
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies
    WHERE tablename = 'user_roles' AND schemaname = 'public' AND cmd = 'INSERT'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.user_roles', pol.policyname);
  END LOOP;
END $$;

-- Only admins can insert roles
CREATE POLICY "Only admins can assign roles"
ON public.user_roles FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Allow the system trigger (supabase_auth_admin) to auto-assign default 'user' role on signup
-- This is handled by the enforce_role_assignment trigger which runs as SECURITY DEFINER

-- 3. Fix leaderboard_archive: restrict to authenticated users only
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies
    WHERE tablename = 'leaderboard_archive' AND schemaname = 'public' AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.leaderboard_archive', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "Authenticated users can view leaderboard archive"
ON public.leaderboard_archive FOR SELECT
TO authenticated
USING (true);
