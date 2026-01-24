-- Fix streak_checkin to exactly match TikTok behavior
-- Key fix: When diff=2 (missed exactly 1 day), don't change last_mined_day or current_streak_days
-- Only mark is_broken=true and set recovery_deadline

CREATE OR REPLACE FUNCTION public.streak_checkin(p_timezone text DEFAULT 'Africa/Nairobi'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  
  -- Get today in specified timezone (Africa/Nairobi)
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
    -- First time mining ever - set streak to 1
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
      -- Just clear any broken state if it exists (e.g., from recovery)
      IF v_streak.is_broken THEN
        UPDATE public.user_streaks
        SET 
          is_broken = false,
          broken_at = NULL,
          recovery_deadline = NULL,
          updated_at = now()
        WHERE user_id = v_user_id;
      END IF;
      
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
      -- CRITICAL: Do NOT change last_mined_day in this branch
      -- CRITICAL: Do NOT change current_streak_days in this branch
      -- This preserves the streak value for recovery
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
      -- diff >= 3: Missed too many days - reset streak to 1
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
$function$;

-- Fix streak_recover to properly validate and restore
CREATE OR REPLACE FUNCTION public.streak_recover(p_timezone text DEFAULT 'Africa/Nairobi'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  
  -- Perform recovery: increment streak by 1 and update last_mined_day to today
  -- This counts today as the next consecutive day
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
$function$;

-- Improved streak_status to return all needed fields
CREATE OR REPLACE FUNCTION public.streak_status(p_timezone text DEFAULT 'Africa/Nairobi'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  
  -- Get today in specified timezone (Africa/Nairobi)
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
  
  -- Check if can recover (is_broken AND within deadline AND diff=2)
  v_can_recover := v_streak.is_broken 
    AND v_streak.recovery_deadline IS NOT NULL 
    AND now() <= v_streak.recovery_deadline
    AND v_diff = 2;
  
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
    'diff_days', v_diff,
    'best_streak', COALESCE(v_streak.mining_streak_best, v_streak.current_streak_days)
  );
END;
$function$;