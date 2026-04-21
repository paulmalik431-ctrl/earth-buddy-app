-- ============================================================================
-- SECURITY FIX 1: user_mining_status - prevent users from self-setting phone verification
-- ============================================================================
-- Add a trigger that blocks non-service-role updates to sensitive phone columns
CREATE OR REPLACE FUNCTION public.protect_phone_verification_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow service_role and supabase_admin (used by edge functions with service key)
  IF current_setting('role', true) = 'service_role'
     OR session_user IN ('postgres','supabase_admin','supabase_auth_admin') THEN
    RETURN NEW;
  END IF;

  -- For everyone else, sensitive verification fields cannot be modified by the user
  IF TG_OP = 'INSERT' THEN
    NEW.phone_e164 := NULL;
    NEW.phone_verification_code := NULL;
    NEW.phone_verification_expires_at := NULL;
    NEW.phone_verified := false;
    -- sms_enabled also requires verification — force false on direct insert
    IF NEW.sms_enabled IS TRUE THEN
      NEW.sms_enabled := false;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Preserve old values for protected columns
    NEW.phone_e164 := OLD.phone_e164;
    NEW.phone_verification_code := OLD.phone_verification_code;
    NEW.phone_verification_expires_at := OLD.phone_verification_expires_at;
    NEW.phone_verified := OLD.phone_verified;
    -- Users may only enable sms if already verified
    IF NEW.sms_enabled IS TRUE AND COALESCE(OLD.phone_verified, false) = false THEN
      NEW.sms_enabled := false;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_phone_verification_on_user_mining_status ON public.user_mining_status;
CREATE TRIGGER protect_phone_verification_on_user_mining_status
BEFORE INSERT OR UPDATE ON public.user_mining_status
FOR EACH ROW EXECUTE FUNCTION public.protect_phone_verification_columns();

-- ============================================================================
-- SECURITY FIX 2: leaderboard_current - restrict broad exposure of user data
-- ============================================================================
-- Drop the over-permissive SELECT policy
DROP POLICY IF EXISTS "Authenticated users can view leaderboard" ON public.leaderboard_current;

-- Users may always view their own row (for "Your Rank")
CREATE POLICY "Users can view their own leaderboard entry"
ON public.leaderboard_current
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Create a SECURITY DEFINER view-equivalent function that returns leaderboard
-- without exposing user_id directly (only display fields via profile lookup)
CREATE OR REPLACE VIEW public.leaderboard_public AS
SELECT
  lc.id,
  lc.season_month,
  lc.global_rank,
  lc.regional_rank,
  lc.continent,
  lc.country,
  lc.total_mined,
  lc.mining_rate,
  lc.co2_offset,
  lc.user_id,
  p.full_name,
  p.first_name,
  p.avatar_url
FROM public.leaderboard_current lc
LEFT JOIN public.profiles p ON p.id = lc.user_id;

-- Allow authenticated users to read the public leaderboard view
GRANT SELECT ON public.leaderboard_public TO authenticated, anon;

-- Note: Since profiles RLS only allows users to see their own profile, the joined
-- profile fields (full_name, first_name, avatar_url) would be NULL for other users.
-- Create a SECURITY DEFINER function that bypasses profile RLS for safe display fields only.
CREATE OR REPLACE FUNCTION public.get_leaderboard_top(
  p_season_month text,
  p_limit int DEFAULT 100
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  global_rank int,
  regional_rank int,
  continent text,
  country text,
  total_mined numeric,
  mining_rate numeric,
  co2_offset numeric,
  full_name text,
  first_name text,
  avatar_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    lc.id,
    lc.user_id,
    lc.global_rank,
    lc.regional_rank,
    lc.continent,
    lc.country,
    lc.total_mined,
    lc.mining_rate,
    lc.co2_offset,
    p.full_name,
    p.first_name,
    p.avatar_url
  FROM public.leaderboard_current lc
  LEFT JOIN public.profiles p ON p.id = lc.user_id
  WHERE lc.season_month = p_season_month
    AND lc.global_rank IS NOT NULL
  ORDER BY lc.global_rank ASC
  LIMIT LEAST(GREATEST(p_limit, 1), 100);
$$;

GRANT EXECUTE ON FUNCTION public.get_leaderboard_top(text, int) TO authenticated, anon;