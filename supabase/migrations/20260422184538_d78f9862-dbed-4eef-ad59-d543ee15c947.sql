-- =============================================
-- TREE PLANTING FEATURE
-- =============================================

-- 1) Table
CREATE TABLE IF NOT EXISTS public.planting_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  planted_at timestamptz NOT NULL DEFAULT now(),
  gps_lat numeric(9,6) NOT NULL,
  gps_lng numeric(9,6) NOT NULL,
  photo_url text NOT NULL,
  followup_photo_url text,
  photo_hash text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','verified','rejected')),
  ecoin_awarded numeric NOT NULL DEFAULT 0,
  followup_due_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  followup_submitted_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_planting_records_user
  ON public.planting_records(user_id, planted_at DESC);
CREATE INDEX IF NOT EXISTS idx_planting_records_followup
  ON public.planting_records(status, followup_due_at)
  WHERE status = 'pending';
CREATE UNIQUE INDEX IF NOT EXISTS uq_planting_records_user_hash
  ON public.planting_records(user_id, photo_hash);

ALTER TABLE public.planting_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own plantings"
  ON public.planting_records FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Users insert own plantings"
  ON public.planting_records FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own plantings"
  ON public.planting_records FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_planting_records_updated_at
  BEFORE UPDATE ON public.planting_records
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) Storage bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('tree-plantings','tree-plantings', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users read own tree photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'tree-plantings'
    AND (auth.uid()::text = (storage.foldername(name))[1]
         OR public.has_role(auth.uid(),'admin'))
  );

CREATE POLICY "Users upload own tree photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tree-plantings'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users update own tree photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'tree-plantings'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 3) RPC: submit initial planting (deposit 100 ECOIN)
CREATE OR REPLACE FUNCTION public.submit_planting(
  p_gps_lat numeric,
  p_gps_lng numeric,
  p_photo_url text,
  p_photo_hash text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_deposit numeric := 100;
  v_record record;
  v_dup_count int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_gps_lat IS NULL OR p_gps_lng IS NULL THEN
    RAISE EXCEPTION 'GPS coordinates required';
  END IF;
  IF p_gps_lat < -90 OR p_gps_lat > 90 OR p_gps_lng < -180 OR p_gps_lng > 180 THEN
    RAISE EXCEPTION 'Invalid GPS coordinates';
  END IF;
  IF p_photo_url IS NULL OR length(p_photo_url) = 0 THEN
    RAISE EXCEPTION 'Photo required';
  END IF;
  IF p_photo_hash IS NULL OR length(p_photo_hash) < 16 THEN
    RAISE EXCEPTION 'Invalid photo hash';
  END IF;

  -- Duplicate check (any user using same hash = likely reused photo)
  SELECT count(*) INTO v_dup_count
  FROM public.planting_records WHERE photo_hash = p_photo_hash;
  IF v_dup_count > 0 THEN
    RAISE EXCEPTION 'Duplicate photo detected';
  END IF;

  INSERT INTO public.planting_records (
    user_id, gps_lat, gps_lng, photo_url, photo_hash,
    status, ecoin_awarded, followup_due_at
  ) VALUES (
    v_uid, p_gps_lat, p_gps_lng, p_photo_url, p_photo_hash,
    'pending', v_deposit, now() + interval '30 days'
  ) RETURNING * INTO v_record;

  -- Credit deposit
  INSERT INTO public.eco_balances (user_id, balance_points, lifetime_points)
  VALUES (v_uid, v_deposit, v_deposit)
  ON CONFLICT (user_id) DO UPDATE SET
    balance_points = public.eco_balances.balance_points + v_deposit,
    lifetime_points = public.eco_balances.lifetime_points + v_deposit,
    updated_at = now();

  INSERT INTO public.eco_ledger (user_id, type, amount, meta)
  VALUES (v_uid, 'earn', v_deposit, jsonb_build_object(
    'reason','tree_planting_deposit',
    'planting_id', v_record.id,
    'gps_lat', p_gps_lat,
    'gps_lng', p_gps_lng
  ));

  RETURN jsonb_build_object(
    'success', true,
    'planting_id', v_record.id,
    'ecoin_awarded', v_deposit,
    'followup_due_at', v_record.followup_due_at,
    'status', v_record.status
  );
END $$;

-- 4) RPC: submit 30-day follow-up photo (final 400 ECOIN)
CREATE OR REPLACE FUNCTION public.submit_planting_followup(
  p_planting_id uuid,
  p_followup_photo_url text,
  p_followup_photo_hash text,
  p_max_distance_meters numeric DEFAULT 50,
  p_current_lat numeric DEFAULT NULL,
  p_current_lng numeric DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_remaining numeric := 400;
  v_record record;
  v_distance numeric;
  v_dup int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_record FROM public.planting_records
  WHERE id = p_planting_id AND user_id = v_uid FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Planting record not found';
  END IF;
  IF v_record.status <> 'pending' THEN
    RAISE EXCEPTION 'Planting already %', v_record.status;
  END IF;
  IF v_record.followup_submitted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Follow-up already submitted';
  END IF;

  -- Duplicate hash check (must differ from the original photo)
  SELECT count(*) INTO v_dup FROM public.planting_records
  WHERE photo_hash = p_followup_photo_hash;
  IF v_dup > 0 THEN
    RAISE EXCEPTION 'Duplicate follow-up photo';
  END IF;

  -- Optional GPS proximity check (haversine, meters)
  IF p_current_lat IS NOT NULL AND p_current_lng IS NOT NULL THEN
    v_distance := 2 * 6371000 * asin(sqrt(
      power(sin(radians((p_current_lat - v_record.gps_lat)/2)), 2) +
      cos(radians(v_record.gps_lat)) * cos(radians(p_current_lat)) *
      power(sin(radians((p_current_lng - v_record.gps_lng)/2)), 2)
    ));
    IF v_distance > p_max_distance_meters THEN
      RAISE EXCEPTION 'Too far from original location (%m)', round(v_distance);
    END IF;
  END IF;

  UPDATE public.planting_records SET
    followup_photo_url = p_followup_photo_url,
    followup_submitted_at = now(),
    status = 'verified',
    ecoin_awarded = ecoin_awarded + v_remaining,
    photo_hash = photo_hash, -- keep original
    updated_at = now()
  WHERE id = p_planting_id;

  -- Insert second hash so it can't be reused
  INSERT INTO public.planting_records (
    user_id, gps_lat, gps_lng, photo_url, photo_hash,
    status, ecoin_awarded, followup_due_at, planted_at,
    rejection_reason
  ) VALUES (
    v_uid, v_record.gps_lat, v_record.gps_lng,
    p_followup_photo_url, p_followup_photo_hash,
    'verified', 0, now(), v_record.planted_at,
    'followup_marker:' || p_planting_id::text
  ) ON CONFLICT (user_id, photo_hash) DO NOTHING;

  -- Credit remainder
  INSERT INTO public.eco_balances (user_id, balance_points, lifetime_points)
  VALUES (v_uid, v_remaining, v_remaining)
  ON CONFLICT (user_id) DO UPDATE SET
    balance_points = public.eco_balances.balance_points + v_remaining,
    lifetime_points = public.eco_balances.lifetime_points + v_remaining,
    updated_at = now();

  INSERT INTO public.eco_ledger (user_id, type, amount, meta)
  VALUES (v_uid, 'earn', v_remaining, jsonb_build_object(
    'reason','tree_planting_verified',
    'planting_id', p_planting_id
  ));

  RETURN jsonb_build_object(
    'success', true,
    'planting_id', p_planting_id,
    'ecoin_awarded', v_remaining,
    'total_awarded', v_record.ecoin_awarded + v_remaining,
    'status', 'verified'
  );
END $$;

-- 5) RPC: list user's plantings for the My Forest map
CREATE OR REPLACE FUNCTION public.get_my_forest()
RETURNS TABLE (
  id uuid,
  planted_at timestamptz,
  gps_lat numeric,
  gps_lng numeric,
  photo_url text,
  status text,
  ecoin_awarded numeric,
  followup_due_at timestamptz,
  followup_submitted_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id, planted_at, gps_lat, gps_lng, photo_url, status,
         ecoin_awarded, followup_due_at, followup_submitted_at
  FROM public.planting_records
  WHERE user_id = auth.uid()
    AND (rejection_reason IS NULL OR rejection_reason NOT LIKE 'followup_marker:%')
  ORDER BY planted_at DESC;
$$;