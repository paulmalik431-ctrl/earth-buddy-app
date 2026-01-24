-- Drop existing simple tables if they exist (clean slate)
DROP TABLE IF EXISTS public.mining_checkins CASCADE;
DROP TABLE IF EXISTS public.user_streaks_simple CASCADE;

-- Create simple streak tracking table
CREATE TABLE public.user_streaks_simple (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak_days integer NOT NULL DEFAULT 0,
  last_mined_day_key text, -- 'YYYY-MM-DD' format in Africa/Nairobi timezone
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create mining checkins table (one row per user per day)
CREATE TABLE public.mining_checkins (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day_key date NOT NULL,
  checked_in_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day_key)
);

-- Enable RLS
ALTER TABLE public.user_streaks_simple ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mining_checkins ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_streaks_simple
CREATE POLICY "Users can view their own streak" ON public.user_streaks_simple
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own streak" ON public.user_streaks_simple
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own streak" ON public.user_streaks_simple
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS policies for mining_checkins
CREATE POLICY "Users can view their own checkins" ON public.mining_checkins
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own checkins" ON public.mining_checkins
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Function: Get streak status (read-only, no side effects)
CREATE OR REPLACE FUNCTION public.streak_status_simple(p_timezone text DEFAULT 'Africa/Nairobi')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_today text;
  v_current_streak integer;
  v_last_mined text;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  -- Get today's date in user timezone
  v_today := to_char((now() AT TIME ZONE p_timezone)::date, 'YYYY-MM-DD');

  -- Get current streak data
  SELECT current_streak_days, last_mined_day_key
  INTO v_current_streak, v_last_mined
  FROM user_streaks_simple
  WHERE user_id = v_user_id;

  -- If no record exists, return 0
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'today_day_key', v_today,
      'current_streak_days', 0,
      'last_mined_day_key', NULL
    );
  END IF;

  RETURN jsonb_build_object(
    'today_day_key', v_today,
    'current_streak_days', v_current_streak,
    'last_mined_day_key', v_last_mined
  );
END;
$$;

-- Function: Check in for mining (applies all streak rules)
CREATE OR REPLACE FUNCTION public.streak_checkin_simple(p_timezone text DEFAULT 'Africa/Nairobi')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_today text;
  v_today_date date;
  v_yesterday text;
  v_current_streak integer;
  v_last_mined text;
  v_new_streak integer;
  v_already_mined boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  -- Get today and yesterday in user timezone
  v_today_date := (now() AT TIME ZONE p_timezone)::date;
  v_today := to_char(v_today_date, 'YYYY-MM-DD');
  v_yesterday := to_char(v_today_date - interval '1 day', 'YYYY-MM-DD');

  -- Check if already mined today
  SELECT EXISTS(
    SELECT 1 FROM mining_checkins 
    WHERE user_id = v_user_id AND day_key = v_today_date
  ) INTO v_already_mined;

  -- Get current streak
  SELECT current_streak_days, last_mined_day_key
  INTO v_current_streak, v_last_mined
  FROM user_streaks_simple
  WHERE user_id = v_user_id;

  -- If already mined today, return current streak (no change)
  IF v_already_mined THEN
    RETURN jsonb_build_object(
      'today_day_key', v_today,
      'current_streak_days', COALESCE(v_current_streak, 1),
      'last_mined_day_key', v_today,
      'already_mined_today', true
    );
  END IF;

  -- Calculate new streak based on rules
  IF v_last_mined IS NULL THEN
    -- First time ever mining
    v_new_streak := 1;
  ELSIF v_last_mined = v_today THEN
    -- Already mined today (shouldn't reach here but safety check)
    v_new_streak := v_current_streak;
  ELSIF v_last_mined = v_yesterday THEN
    -- Mined yesterday, increment streak
    v_new_streak := LEAST(v_current_streak + 1, 730);
  ELSE
    -- Missed a day, reset to 1
    v_new_streak := 1;
  END IF;

  -- Insert checkin record
  INSERT INTO mining_checkins (user_id, day_key, checked_in_at)
  VALUES (v_user_id, v_today_date, now())
  ON CONFLICT (user_id, day_key) DO NOTHING;

  -- Upsert streak record
  INSERT INTO user_streaks_simple (user_id, current_streak_days, last_mined_day_key, updated_at)
  VALUES (v_user_id, v_new_streak, v_today, now())
  ON CONFLICT (user_id) DO UPDATE SET
    current_streak_days = v_new_streak,
    last_mined_day_key = v_today,
    updated_at = now();

  RETURN jsonb_build_object(
    'today_day_key', v_today,
    'current_streak_days', v_new_streak,
    'last_mined_day_key', v_today,
    'already_mined_today', false
  );
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.streak_status_simple(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.streak_checkin_simple(text) TO authenticated;