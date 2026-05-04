
-- =========================================================
-- Lock down direct client writes on sensitive tables
-- =========================================================

-- mining_sessions: drop client INSERT/UPDATE; keep SELECT
DROP POLICY IF EXISTS "Users can insert their sessions via functions" ON public.mining_sessions;
DROP POLICY IF EXISTS "Users can update their sessions" ON public.mining_sessions;

-- user_streaks: drop client INSERT/UPDATE; keep SELECT
DROP POLICY IF EXISTS "Users can insert their own streak" ON public.user_streaks;
DROP POLICY IF EXISTS "Users can update their own streak" ON public.user_streaks;

-- user_streaks_simple: drop client INSERT/UPDATE; keep SELECT
DROP POLICY IF EXISTS "Users can insert their own streak" ON public.user_streaks_simple;
DROP POLICY IF EXISTS "Users can update their own streak" ON public.user_streaks_simple;

-- user_usd_balances: drop client INSERT
DROP POLICY IF EXISTS "Users can insert their own USD balance" ON public.user_usd_balances;

-- user_earnings: drop client INSERT
DROP POLICY IF EXISTS "Users can insert their own earnings" ON public.user_earnings;

-- daily_green_actions: drop client INSERT/UPDATE
DROP POLICY IF EXISTS "Users can insert their own green actions" ON public.daily_green_actions;
DROP POLICY IF EXISTS "Users can update their own green actions" ON public.daily_green_actions;

-- ad_support_history: drop client INSERT
DROP POLICY IF EXISTS "Users can insert their own ad support history" ON public.ad_support_history;

-- fuel_redemptions: drop client INSERT (must be created via SECURITY DEFINER edge function)
DROP POLICY IF EXISTS "Users can create their own redemptions" ON public.fuel_redemptions;

-- user_mining_status: drop unrestricted INSERT/UPDATE
DROP POLICY IF EXISTS "Users can insert their own mining status" ON public.user_mining_status;
DROP POLICY IF EXISTS "Users can update their own mining status" ON public.user_mining_status;

-- purchase_orders: drop user UPDATE (admin-only via existing admin policy + edge functions)
DROP POLICY IF EXISTS "Users can update only their own purchase orders" ON public.purchase_orders;

-- user_roles: consolidate duplicate permissive INSERT policies. Keep only the RESTRICTIVE one.
DROP POLICY IF EXISTS "Only admins can assign roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can insert roles via RLS" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can delete roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can update roles" ON public.user_roles;
-- The RESTRICTIVE policies remain in place and are sufficient gates for admin-only writes.
-- Add a single permissive admin policy for each write so writes are actually allowed for admins.
CREATE POLICY "Admins manage roles - insert"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage roles - update"
  ON public.user_roles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage roles - delete"
  ON public.user_roles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- =========================================================
-- Notification preferences RPC (replaces direct client write)
-- =========================================================
CREATE OR REPLACE FUNCTION public.update_notification_preferences(
  p_push_enabled boolean DEFAULT NULL,
  p_email_enabled boolean DEFAULT NULL,
  p_sms_enabled boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_phone_verified boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Ensure row exists
  INSERT INTO public.user_mining_status (user_id, push_enabled, email_enabled, sms_enabled)
  VALUES (v_uid, COALESCE(p_push_enabled, true), COALESCE(p_email_enabled, true), false)
  ON CONFLICT (user_id) DO NOTHING;

  -- Read phone_verified to gate sms toggle
  SELECT phone_verified INTO v_phone_verified
  FROM public.user_mining_status WHERE user_id = v_uid;

  UPDATE public.user_mining_status
  SET
    push_enabled  = COALESCE(p_push_enabled,  push_enabled),
    email_enabled = COALESCE(p_email_enabled, email_enabled),
    sms_enabled   = CASE
                      WHEN p_sms_enabled IS NULL THEN sms_enabled
                      WHEN p_sms_enabled = true AND COALESCE(v_phone_verified, false) = false THEN false
                      ELSE p_sms_enabled
                    END,
    updated_at = now()
  WHERE user_id = v_uid;

  RETURN (
    SELECT jsonb_build_object(
      'push_enabled',   push_enabled,
      'email_enabled',  email_enabled,
      'sms_enabled',    sms_enabled,
      'phone_verified', phone_verified
    )
    FROM public.user_mining_status WHERE user_id = v_uid
  );
END;
$$;

REVOKE ALL ON FUNCTION public.update_notification_preferences(boolean, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_notification_preferences(boolean, boolean, boolean) TO authenticated;
