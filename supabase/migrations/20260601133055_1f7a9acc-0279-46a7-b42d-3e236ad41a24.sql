
DROP POLICY IF EXISTS "Users can update their own journeys" ON public.green_journeys;
DROP POLICY IF EXISTS "Users can insert their own streak events" ON public.streak_events;
DROP POLICY IF EXISTS "Users can insert their own notification events" ON public.notification_events;

CREATE OR REPLACE FUNCTION public.log_notification_event(
  p_event_type text,
  p_channel text DEFAULT NULL,
  p_meta jsonb DEFAULT '{}'::jsonb
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_event_type IS NULL OR p_event_type NOT IN (
    'push_received','push_opened','push_dismissed','push_action',
    'permission_granted','permission_denied','permission_prompt_shown',
    'onesignal_subscribed','onesignal_unsubscribed','onesignal_linked',
    'notification_settings_changed'
  ) THEN
    RAISE EXCEPTION 'Invalid event_type';
  END IF;

  IF p_channel IS NOT NULL AND p_channel NOT IN ('push','email','sms','in_app') THEN
    RAISE EXCEPTION 'Invalid channel';
  END IF;

  IF octet_length(COALESCE(p_meta::text, '')) > 4096 THEN
    RAISE EXCEPTION 'meta too large';
  END IF;

  INSERT INTO public.notification_events (user_id, event_type, channel, meta)
  VALUES (v_uid, p_event_type, p_channel, COALESCE(p_meta, '{}'::jsonb));
END;
$$;

REVOKE ALL ON FUNCTION public.log_notification_event(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_notification_event(text, text, jsonb) TO authenticated;

DROP POLICY IF EXISTS "Partners can view redemptions for their station" ON public.fuel_redemptions;
DROP POLICY IF EXISTS "Partners can update redemptions for their station" ON public.fuel_redemptions;

CREATE OR REPLACE FUNCTION public.partner_list_redemptions(p_station_id uuid)
RETURNS TABLE (
  id uuid,
  voucher_code text,
  status text,
  liters numeric,
  ecoin_amount numeric,
  country_code text,
  fuel_price_at_redemption numeric,
  expires_at timestamptz,
  created_at timestamptz,
  verified_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT fr.id, fr.voucher_code, fr.status, fr.liters, fr.ecoin_amount,
         fr.country_code, fr.fuel_price_at_redemption, fr.expires_at,
         fr.created_at, fr.verified_at
  FROM public.fuel_redemptions fr
  WHERE fr.partner_station_id = p_station_id
    AND EXISTS (
      SELECT 1 FROM public.partner_stations ps
      WHERE ps.id = p_station_id AND ps.owner_user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.partner_list_redemptions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.partner_list_redemptions(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.partner_verify_redemption(
  p_voucher_code text,
  p_station_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.partner_stations
    WHERE id = p_station_id AND owner_user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'Not authorized for this station';
  END IF;

  UPDATE public.fuel_redemptions
  SET status = 'redeemed',
      verified_by = v_uid,
      verified_at = now(),
      updated_at = now()
  WHERE voucher_code = p_voucher_code
    AND partner_station_id = p_station_id
    AND status = 'pending'
    AND (expires_at IS NULL OR expires_at > now())
  RETURNING id, voucher_code, status, liters, ecoin_amount INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Voucher not found, already redeemed, or expired';
  END IF;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'voucher_code', v_row.voucher_code,
    'status', v_row.status,
    'liters', v_row.liters,
    'ecoin_amount', v_row.ecoin_amount
  );
END;
$$;

REVOKE ALL ON FUNCTION public.partner_verify_redemption(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.partner_verify_redemption(text, uuid) TO authenticated;
