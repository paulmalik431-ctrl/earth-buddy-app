-- 1. Add multiplier column to daily_green_actions
ALTER TABLE public.daily_green_actions
  ADD COLUMN IF NOT EXISTS multiplier numeric NOT NULL DEFAULT 1.0;

-- 2. Create green_journeys table
CREATE TABLE IF NOT EXISTS public.green_journeys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  distance_meters numeric NOT NULL DEFAULT 0,
  duration_seconds integer NOT NULL DEFAULT 0,
  avg_speed_kmh numeric NOT NULL DEFAULT 0,
  max_speed_kmh numeric NOT NULL DEFAULT 0,
  sustained_transit_seconds integer NOT NULL DEFAULT 0,
  classification text NOT NULL DEFAULT 'in_progress',
  ecoin_awarded numeric NOT NULL DEFAULT 0,
  multiplier_applied numeric NOT NULL DEFAULT 1.0,
  route_points jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_green_journeys_user_started
  ON public.green_journeys(user_id, started_at DESC);

ALTER TABLE public.green_journeys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own journeys"
  ON public.green_journeys FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own journeys"
  ON public.green_journeys FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own journeys"
  ON public.green_journeys FOR UPDATE
  USING (auth.uid() = user_id);

CREATE TRIGGER trg_green_journeys_updated_at
  BEFORE UPDATE ON public.green_journeys
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. RPC to record a finished journey, classify, and award ECOIN
CREATE OR REPLACE FUNCTION public.record_green_journey(
  p_journey_id uuid,
  p_distance_meters numeric,
  p_duration_seconds integer,
  p_avg_speed_kmh numeric,
  p_max_speed_kmh numeric,
  p_sustained_transit_seconds integer,
  p_route_points jsonb,
  p_timezone text DEFAULT 'Africa/Nairobi'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_classification text;
  v_award numeric := 0;
  v_multiplier numeric := 1.0;
  v_action_type text;
  v_today date := (now() AT TIME ZONE COALESCE(p_timezone, 'Africa/Nairobi'))::date;
  v_existing_award numeric := 0;
  v_journey_user uuid;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('error', 'unauthenticated');
  END IF;

  -- Verify journey ownership if provided
  IF p_journey_id IS NOT NULL THEN
    SELECT user_id INTO v_journey_user FROM public.green_journeys WHERE id = p_journey_id;
    IF v_journey_user IS NOT NULL AND v_journey_user <> v_user THEN
      RETURN jsonb_build_object('error', 'forbidden');
    END IF;
  END IF;

  -- Classify
  IF p_avg_speed_kmh > 60 THEN
    v_classification := 'private_vehicle';
  ELSIF p_avg_speed_kmh BETWEEN 15 AND 60 AND p_sustained_transit_seconds >= 300 AND p_distance_meters >= 5000 THEN
    v_classification := 'public_transport';
    v_award := 1.0;
    v_multiplier := 2.0;
    v_action_type := 'public_transport';
  ELSIF p_avg_speed_kmh BETWEEN 3 AND 7 AND p_distance_meters >= 2000 THEN
    v_classification := 'walking';
    v_award := 0.3;
    v_action_type := 'walking';
  ELSE
    v_classification := 'unverified';
  END IF;

  -- Update or insert journey row
  IF p_journey_id IS NOT NULL AND v_journey_user IS NOT NULL THEN
    UPDATE public.green_journeys
       SET ended_at = now(),
           distance_meters = p_distance_meters,
           duration_seconds = p_duration_seconds,
           avg_speed_kmh = p_avg_speed_kmh,
           max_speed_kmh = p_max_speed_kmh,
           sustained_transit_seconds = p_sustained_transit_seconds,
           route_points = COALESCE(p_route_points, '[]'::jsonb),
           classification = v_classification,
           ecoin_awarded = v_award,
           multiplier_applied = v_multiplier
     WHERE id = p_journey_id;
  ELSE
    INSERT INTO public.green_journeys (
      id, user_id, started_at, ended_at, distance_meters, duration_seconds,
      avg_speed_kmh, max_speed_kmh, sustained_transit_seconds, route_points,
      classification, ecoin_awarded, multiplier_applied
    ) VALUES (
      COALESCE(p_journey_id, gen_random_uuid()), v_user,
      now() - make_interval(secs => p_duration_seconds), now(),
      p_distance_meters, p_duration_seconds,
      p_avg_speed_kmh, p_max_speed_kmh, p_sustained_transit_seconds,
      COALESCE(p_route_points, '[]'::jsonb),
      v_classification, v_award, v_multiplier
    )
    RETURNING id INTO p_journey_id;
  END IF;

  -- Award + log if applicable
  IF v_award > 0 AND v_action_type IS NOT NULL THEN
    -- Check if already awarded today for same action_type to avoid double-credit
    SELECT COALESCE(ecoin_awarded, 0) INTO v_existing_award
      FROM public.daily_green_actions
     WHERE user_id = v_user AND date = v_today AND action_type = v_action_type;

    IF v_existing_award IS NULL OR v_existing_award = 0 THEN
      INSERT INTO public.daily_green_actions (
        user_id, date, action_type, value, ecoin_awarded, multiplier, verified, gps_displacement_meters
      ) VALUES (
        v_user, v_today, v_action_type, p_distance_meters, v_award, v_multiplier, true, p_distance_meters
      )
      ON CONFLICT (user_id, date, action_type) DO UPDATE
        SET value = EXCLUDED.value,
            ecoin_awarded = EXCLUDED.ecoin_awarded,
            multiplier = EXCLUDED.multiplier,
            verified = true,
            gps_displacement_meters = EXCLUDED.gps_displacement_meters,
            updated_at = now();

      -- Credit balance
      INSERT INTO public.eco_balances (user_id, balance_points, lifetime_points)
        VALUES (v_user, v_award, v_award)
        ON CONFLICT (user_id) DO UPDATE
          SET balance_points = public.eco_balances.balance_points + v_award,
              lifetime_points = public.eco_balances.lifetime_points + v_award,
              updated_at = now();

      -- Ledger entry
      INSERT INTO public.eco_ledger (user_id, type, amount, meta)
        VALUES (v_user, 'reward', v_award,
          jsonb_build_object('source', 'green_journey', 'classification', v_classification,
                             'distance_m', p_distance_meters, 'multiplier', v_multiplier));
    ELSE
      v_award := 0; -- Already awarded today
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'journey_id', p_journey_id,
    'classification', v_classification,
    'distance_meters', p_distance_meters,
    'avg_speed_kmh', p_avg_speed_kmh,
    'ecoin_awarded', v_award,
    'multiplier', v_multiplier,
    'just_awarded', v_award > 0
  );
END;
$$;

-- Add unique constraint on daily_green_actions if missing (per user/date/action_type)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'daily_green_actions_user_date_action_unique'
  ) THEN
    ALTER TABLE public.daily_green_actions
      ADD CONSTRAINT daily_green_actions_user_date_action_unique
      UNIQUE (user_id, date, action_type);
  END IF;
END $$;