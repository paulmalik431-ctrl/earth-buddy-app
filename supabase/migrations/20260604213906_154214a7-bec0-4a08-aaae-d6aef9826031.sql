DROP POLICY IF EXISTS "Invitees can update their own referrals" ON public.referrals;

CREATE OR REPLACE FUNCTION public.green_journeys_sanitize_rewards()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) <> 'service_role' THEN
    NEW.ecoin_awarded := 0;
    NEW.multiplier_applied := 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS green_journeys_sanitize_rewards_trg ON public.green_journeys;
CREATE TRIGGER green_journeys_sanitize_rewards_trg
BEFORE INSERT OR UPDATE ON public.green_journeys
FOR EACH ROW
EXECUTE FUNCTION public.green_journeys_sanitize_rewards();