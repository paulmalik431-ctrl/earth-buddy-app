
-- First, ensure the user_streaks table has the correct columns
-- Add missing columns if they don't exist
DO $$
BEGIN
  -- Add is_broken column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_streaks' AND column_name = 'is_broken') THEN
    ALTER TABLE public.user_streaks ADD COLUMN is_broken boolean NOT NULL DEFAULT false;
  END IF;
  
  -- Add broken_at column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_streaks' AND column_name = 'broken_at') THEN
    ALTER TABLE public.user_streaks ADD COLUMN broken_at timestamptz;
  END IF;
  
  -- Add recovery_deadline column if not exists (rename from grace_deadline if exists)
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_streaks' AND column_name = 'grace_deadline') THEN
    ALTER TABLE public.user_streaks RENAME COLUMN grace_deadline TO recovery_deadline;
  ELSIF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_streaks' AND column_name = 'recovery_deadline') THEN
    ALTER TABLE public.user_streaks ADD COLUMN recovery_deadline timestamptz;
  END IF;
  
  -- Ensure last_mined_day_key exists as DATE type column called last_mined_day
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_streaks' AND column_name = 'last_mined_day') THEN
    -- Check if last_mined_day_key exists and convert it
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_streaks' AND column_name = 'last_mined_day_key') THEN
      ALTER TABLE public.user_streaks ADD COLUMN last_mined_day date;
      UPDATE public.user_streaks SET last_mined_day = last_mined_day_key::date WHERE last_mined_day_key IS NOT NULL;
    ELSE
      ALTER TABLE public.user_streaks ADD COLUMN last_mined_day date;
    END IF;
  END IF;
END $$;

-- Drop existing functions to recreate with correct logic
DROP FUNCTION IF EXISTS public.streak_status(text);
DROP FUNCTION IF EXISTS public.streak_checkin(text);
DROP FUNCTION IF EXISTS public.streak_recover();

-- Create streak_status function
CREATE OR REPLACE FUNCTION public.streak_status(p_timezone text DEFAULT 'Africa/Nairobi')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_today date;
  v_streak record;
  v_diff int;
  v_can_recover boolean;
  v_recovery_seconds int;
BEGIN
  -- Get authenticated user
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Get today in specified timezone
  v_today := (now() AT TIME ZONE p_timezone)::date;
  
  -- Get or create streak record
  INSERT INTO public.user_streaks (user_id, current_streak_days, is_broken)
  VALUES (v_user_id, 0, false)
  ON CONFLICT (user_id) DO NOTHING;
  
  SELECT * INTO v_streak
  FROM public.user_streaks
  WHERE user_id = v_user_id;
  
  -- Calculate diff days
  IF v_streak.last_mined_day IS NULL THEN
    v_diff := NULL;
  ELSE
    v_diff := v_today - v_streak.last_mined_day;
  END IF;
  
  -- Check if can recover (is_broken AND within deadline)
  v_can_recover := v_streak.is_broken 
    AND v_streak.recovery_deadline IS NOT NULL 
    AND now() <= v_streak.recovery_deadline;
  
  -- Calculate recovery seconds left
  IF v_can_recover THEN
    v_recovery_seconds := GREATEST(0, EXTRACT(EPOCH FROM (v_streak.recovery_deadline - now()))::int);
  ELSE
    v_recovery_seconds := 0;
  END IF;
  
  RETURN jsonb_build_object(
    'today_day_key', v_today::text,
    'current_streak_days', v_streak.current_streak_days,
    'last_mined_day_key', v_streak.last_mined_day::text,
    'is_broken', v_streak.is_broken,
    'can_recover', v_can_recover,
    'recovery_seconds_left', v_recovery_seconds,
    'diff_days', v_diff
  );
END;
$$;

-- Create streak_checkin function
CREATE OR REPLACE FUNCTION public.streak_checkin(p_timezone text DEFAULT 'Africa/Nairobi')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_today date;
  v_streak record;
  v_diff int;
  v_result jsonb;
BEGIN
  -- Get authenticated user
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Get today in specified timezone
  v_today := (now() AT TIME ZONE p_timezone)::date;
  
  -- Get or create streak record with row lock
  INSERT INTO public.user_streaks (user_id, current_streak_days, is_broken)
  VALUES (v_user_id, 0, false)
  ON CONFLICT (user_id) DO NOTHING;
  
  SELECT * INTO v_streak
  FROM public.user_streaks
  WHERE user_id = v_user_id
  FOR UPDATE;
  
  -- Calculate diff days
  IF v_streak.last_mined_day IS NULL THEN
    -- First time mining ever
    UPDATE public.user_streaks
    SET 
      current_streak_days = 1,
      last_mined_day = v_today,
      is_broken = false,
      broken_at = NULL,
      recovery_deadline = NULL,
      updated_at = now()
    WHERE user_id = v_user_id;
    
  ELSE
    v_diff := v_today - v_streak.last_mined_day;
    
    IF v_diff = 0 THEN
      -- Already mined today, no change needed
      NULL;
      
    ELSIF v_diff = 1 THEN
      -- Consecutive day - increment streak
      UPDATE public.user_streaks
      SET 
        current_streak_days = current_streak_days + 1,
        last_mined_day = v_today,
        is_broken = false,
        broken_at = NULL,
        recovery_deadline = NULL,
        updated_at = now()
      WHERE user_id = v_user_id;
      
    ELSIF v_diff = 2 THEN
      -- Missed exactly one day - mark as broken with 24h recovery window
      -- IMPORTANT: Do NOT change last_mined_day or current_streak_days here
      -- Only set broken state if not already broken
      IF NOT v_streak.is_broken THEN
        UPDATE public.user_streaks
        SET 
          is_broken = true,
          broken_at = now(),
          recovery_deadline = now() + interval '24 hours',
          updated_at = now()
        WHERE user_id = v_user_id;
      END IF;
      
    ELSE
      -- diff >= 3: Missed too many days - reset streak
      UPDATE public.user_streaks
      SET 
        current_streak_days = 1,
        last_mined_day = v_today,
        is_broken = false,
        broken_at = NULL,
        recovery_deadline = NULL,
        updated_at = now()
      WHERE user_id = v_user_id;
    END IF;
  END IF;
  
  -- Return current status
  RETURN public.streak_status(p_timezone);
END;
$$;

-- Create streak_recover function
CREATE OR REPLACE FUNCTION public.streak_recover(p_timezone text DEFAULT 'Africa/Nairobi')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_today date;
  v_streak record;
  v_diff int;
BEGIN
  -- Get authenticated user
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Get today in specified timezone
  v_today := (now() AT TIME ZONE p_timezone)::date;
  
  -- Get streak record with row lock
  SELECT * INTO v_streak
  FROM public.user_streaks
  WHERE user_id = v_user_id
  FOR UPDATE;
  
  IF v_streak IS NULL THEN
    RAISE EXCEPTION 'No streak record found';
  END IF;
  
  -- Check recovery conditions
  IF NOT v_streak.is_broken THEN
    RAISE EXCEPTION 'Streak is not broken';
  END IF;
  
  IF v_streak.recovery_deadline IS NULL OR now() > v_streak.recovery_deadline THEN
    RAISE EXCEPTION 'Recovery window has expired';
  END IF;
  
  -- Calculate diff to verify we're still in the valid window
  IF v_streak.last_mined_day IS NOT NULL THEN
    v_diff := v_today - v_streak.last_mined_day;
    
    -- Only allow recovery if diff is 2 (missed exactly one day)
    IF v_diff != 2 THEN
      RAISE EXCEPTION 'Invalid recovery state: diff is %', v_diff;
    END IF;
  END IF;
  
  -- Perform recovery: increment streak and update last_mined_day
  UPDATE public.user_streaks
  SET 
    current_streak_days = current_streak_days + 1,
    last_mined_day = v_today,
    is_broken = false,
    broken_at = NULL,
    recovery_deadline = NULL,
    recovery_count = COALESCE(recovery_count, 0) + 1,
    updated_at = now()
  WHERE user_id = v_user_id;
  
  -- Return updated status
  RETURN public.streak_status(p_timezone);
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.streak_status(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.streak_checkin(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.streak_recover(text) TO authenticated;
