-- Create daily_green_actions table to track step counter and other green actions
CREATE TABLE public.daily_green_actions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  action_type TEXT NOT NULL DEFAULT 'steps',
  value NUMERIC NOT NULL DEFAULT 0,
  ecoin_awarded NUMERIC NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT false,
  gps_displacement_meters NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, date, action_type)
);

-- Enable RLS
ALTER TABLE public.daily_green_actions ENABLE ROW LEVEL SECURITY;

-- Users can view their own green actions
CREATE POLICY "Users can view their own green actions"
  ON public.daily_green_actions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own green actions
CREATE POLICY "Users can insert their own green actions"
  ON public.daily_green_actions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own green actions
CREATE POLICY "Users can update their own green actions"
  ON public.daily_green_actions
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Trigger to keep updated_at fresh
CREATE TRIGGER update_daily_green_actions_updated_at
  BEFORE UPDATE ON public.daily_green_actions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index for fast user/date lookups
CREATE INDEX idx_daily_green_actions_user_date 
  ON public.daily_green_actions(user_id, date DESC);

-- Atomic RPC to record steps and award ECOIN bonus when 5,000 steps reached with valid GPS
CREATE OR REPLACE FUNCTION public.record_step_progress(
  p_steps INTEGER,
  p_gps_displacement_meters NUMERIC,
  p_timezone TEXT DEFAULT 'Africa/Nairobi'
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_today DATE;
  v_record RECORD;
  v_threshold INTEGER := 5000;
  v_min_displacement NUMERIC := 500;
  v_reward NUMERIC := 0.2;
  v_should_award BOOLEAN := false;
  v_already_verified BOOLEAN := false;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_today := (now() AT TIME ZONE p_timezone)::date;

  -- Upsert the daily steps record (always keep the highest values seen today)
  INSERT INTO public.daily_green_actions (
    user_id, date, action_type, value, gps_displacement_meters, ecoin_awarded, verified
  ) VALUES (
    v_user_id, v_today, 'steps', p_steps, p_gps_displacement_meters, 0, false
  )
  ON CONFLICT (user_id, date, action_type) DO UPDATE SET
    value = GREATEST(public.daily_green_actions.value, EXCLUDED.value),
    gps_displacement_meters = GREATEST(
      public.daily_green_actions.gps_displacement_meters,
      EXCLUDED.gps_displacement_meters
    ),
    updated_at = now()
  RETURNING * INTO v_record;

  v_already_verified := v_record.verified;

  -- Award the bonus once per day when both thresholds are met
  IF NOT v_already_verified
     AND v_record.value >= v_threshold
     AND v_record.gps_displacement_meters >= v_min_displacement THEN
    v_should_award := true;

    UPDATE public.daily_green_actions
    SET verified = true,
        ecoin_awarded = v_reward,
        updated_at = now()
    WHERE id = v_record.id;

    -- Credit the user's ECOIN balance
    INSERT INTO public.eco_balances (user_id, balance_points, lifetime_points)
    VALUES (v_user_id, v_reward, v_reward)
    ON CONFLICT (user_id) DO UPDATE SET
      balance_points = public.eco_balances.balance_points + v_reward,
      lifetime_points = public.eco_balances.lifetime_points + v_reward,
      updated_at = now();

    -- Log to ledger
    INSERT INTO public.eco_ledger (user_id, type, amount, meta)
    VALUES (
      v_user_id,
      'earn',
      v_reward,
      jsonb_build_object(
        'reason', 'step_counter_5000',
        'steps', v_record.value,
        'gps_meters', v_record.gps_displacement_meters,
        'date', v_today
      )
    );
  END IF;

  RETURN jsonb_build_object(
    'steps', v_record.value,
    'goal', v_threshold,
    'gps_meters', v_record.gps_displacement_meters,
    'min_gps_meters', v_min_displacement,
    'verified', v_should_award OR v_already_verified,
    'ecoin_awarded', CASE WHEN v_should_award THEN v_reward ELSE v_record.ecoin_awarded END,
    'just_awarded', v_should_award,
    'date', v_today
  );
END;
$$;