
-- 1) Create server-only phone_verifications table
CREATE TABLE IF NOT EXISTS public.phone_verifications (
  user_id uuid PRIMARY KEY,
  phone_e164 text NOT NULL,
  verification_code text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.phone_verifications ENABLE ROW LEVEL SECURITY;
-- No policies: only service_role (which bypasses RLS) can access.

-- Migrate any in-flight verification rows from user_mining_status (best effort)
INSERT INTO public.phone_verifications (user_id, phone_e164, verification_code, expires_at)
SELECT user_id, phone_e164, phone_verification_code, phone_verification_expires_at
FROM public.user_mining_status
WHERE phone_e164 IS NOT NULL
  AND phone_verification_code IS NOT NULL
  AND phone_verification_expires_at IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

-- Drop dependent trigger then function, then drop columns
DROP TRIGGER IF EXISTS protect_phone_verification_on_user_mining_status ON public.user_mining_status;
DROP TRIGGER IF EXISTS protect_phone_verification_columns_trg ON public.user_mining_status;
DROP FUNCTION IF EXISTS public.protect_phone_verification_columns() CASCADE;

ALTER TABLE public.user_mining_status
  DROP COLUMN IF EXISTS phone_verification_code,
  DROP COLUMN IF EXISTS phone_verification_expires_at;

-- Slimmer protection trigger for remaining sensitive columns
CREATE OR REPLACE FUNCTION public.protect_phone_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role'
     OR session_user IN ('postgres','supabase_admin','supabase_auth_admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.phone_e164 := NULL;
    NEW.phone_verified := false;
    IF NEW.sms_enabled IS TRUE THEN
      NEW.sms_enabled := false;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.phone_e164 := OLD.phone_e164;
    NEW.phone_verified := OLD.phone_verified;
    IF NEW.sms_enabled IS TRUE AND COALESCE(OLD.phone_verified, false) = false THEN
      NEW.sms_enabled := false;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_phone_columns_trg ON public.user_mining_status;
CREATE TRIGGER protect_phone_columns_trg
BEFORE INSERT OR UPDATE ON public.user_mining_status
FOR EACH ROW EXECUTE FUNCTION public.protect_phone_columns();

-- 2) Tighten leaderboard_archive RLS to self-only
DROP POLICY IF EXISTS "Authenticated users can view leaderboard archive" ON public.leaderboard_archive;

CREATE POLICY "Users can view their own leaderboard archive entries"
ON public.leaderboard_archive
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 3) Lock down has_role so users cannot probe other users' roles
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO service_role;
