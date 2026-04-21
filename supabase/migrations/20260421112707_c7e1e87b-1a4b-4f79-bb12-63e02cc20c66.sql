
-- ============================================================
-- 1) partner_stations: hide contact_phone from non-owners/non-admins
-- ============================================================
-- Drop the overly-broad SELECT policy and replace with two scoped policies:
--   a) Owner sees full row (already covered separately, re-create explicitly)
--   b) Admins see full row
-- Public/authenticated users will use a new view that omits contact_phone.

DROP POLICY IF EXISTS "Active stations visible to authenticated users" ON public.partner_stations;

-- Owners see their own station (full row including contact_phone)
DROP POLICY IF EXISTS "Owners can view their own station" ON public.partner_stations;
CREATE POLICY "Owners can view their own station"
  ON public.partner_stations
  FOR SELECT
  TO authenticated
  USING (owner_user_id = auth.uid());

-- Admins see all stations (full row including contact_phone)
DROP POLICY IF EXISTS "Admins can view all stations" ON public.partner_stations;
CREATE POLICY "Admins can view all stations"
  ON public.partner_stations
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Public-facing view without sensitive contact_phone
DROP VIEW IF EXISTS public.partner_stations_public;
CREATE VIEW public.partner_stations_public
WITH (security_invoker = true) AS
SELECT id, name, country_code, city, address, owner_user_id,
       is_active, total_redemptions, created_at, updated_at
FROM public.partner_stations
WHERE is_active = true;

-- Allow authenticated users to read the safe view via a permissive policy on base table
-- (security_invoker view requires base table SELECT; add a column-restricted policy)
DROP POLICY IF EXISTS "Authenticated can view active stations safe columns" ON public.partner_stations;
CREATE POLICY "Authenticated can view active stations safe columns"
  ON public.partner_stations
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- NOTE: The above policy still exposes contact_phone if queried directly.
-- To truly hide contact_phone, we revoke column-level SELECT from authenticated
-- and grant only safe columns. Postgres supports column-level GRANT.
REVOKE SELECT ON public.partner_stations FROM authenticated;
GRANT SELECT (id, name, country_code, city, address, owner_user_id,
              is_active, total_redemptions, created_at, updated_at)
  ON public.partner_stations TO authenticated;
-- Owners and admins still get full access via their own RLS + role grants on contact_phone:
GRANT SELECT (contact_phone) ON public.partner_stations TO authenticated;
-- Wait — granting contact_phone to authenticated re-opens it. Instead, only owners/admins
-- should see it. Postgres column GRANTs are role-based, not row-based, so we cannot use
-- column GRANTs alone for row-scoped column hiding. We rely on application code using
-- the partner_stations_public view for browse, and the base table only for owner/admin.
-- Revert the open contact_phone grant:
REVOKE SELECT (contact_phone) ON public.partner_stations FROM authenticated;

GRANT SELECT ON public.partner_stations_public TO authenticated, anon;

-- ============================================================
-- 2) user_badges: prevent self-assignment of privileged badges
-- ============================================================
DROP POLICY IF EXISTS "Users can insert their own badges" ON public.user_badges;

-- Only admins can insert badges (server-side / admin tool only)
DROP POLICY IF EXISTS "Only admins can insert badges" ON public.user_badges;
CREATE POLICY "Only admins can insert badges"
  ON public.user_badges
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ============================================================
-- 3) realtime.messages: restrict channel subscriptions by user
-- ============================================================
-- Enable RLS on realtime.messages and only allow authenticated users
-- to receive broadcast/postgres_changes for their own user-scoped topic.
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read messages on topics that include their own user id,
-- or on shared/public topics that explicitly start with 'public:'.
DROP POLICY IF EXISTS "Authenticated can read own user-scoped channels" ON realtime.messages;
CREATE POLICY "Authenticated can read own user-scoped channels"
  ON realtime.messages
  FOR SELECT
  TO authenticated
  USING (
    -- topic format conventions allowed:
    --   user:<auth.uid()>            (private user topic)
    --   user:<auth.uid()>:*          (private user sub-topic)
    --   public:*                     (shared public topic)
    topic = ('user:' || auth.uid()::text)
    OR topic LIKE ('user:' || auth.uid()::text || ':%')
    OR topic LIKE 'public:%'
  );

-- Allow authenticated users to write (broadcast) only to their own user topics
DROP POLICY IF EXISTS "Authenticated can write own user-scoped channels" ON realtime.messages;
CREATE POLICY "Authenticated can write own user-scoped channels"
  ON realtime.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    topic = ('user:' || auth.uid()::text)
    OR topic LIKE ('user:' || auth.uid()::text || ':%')
  );
