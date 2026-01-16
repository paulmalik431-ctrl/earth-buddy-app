-- ============================================================
-- STREAK SYSTEM REDESIGN - Clean, tamper-resistant streak tracking
-- ============================================================

-- 1. Add new columns to user_streaks if they don't exist
ALTER TABLE public.user_streaks
  ADD COLUMN IF NOT EXISTS last_mined_day_key TEXT,
  ADD COLUMN IF NOT EXISTS missed_day_key TEXT,
  ADD COLUMN IF NOT EXISTS recovery_used_for_day_key TEXT,
  ADD COLUMN IF NOT EXISTS grace_deadline TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS streak_before_break INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS recovery_count INTEGER DEFAULT 0;

-- 2. Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_streaks_user_id ON public.user_streaks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_streaks_last_mined ON public.user_streaks(last_mined_day_key);

-- 3. Add unique constraint on streak_events for deduplication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'streak_events_user_streak_date_unique'
  ) THEN
    ALTER TABLE public.streak_events 
      ADD CONSTRAINT streak_events_user_streak_date_unique 
      UNIQUE (user_id, streak_type, event_date);
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 4. Create function to safely increment streak (transactional, prevents double-increment)
CREATE OR REPLACE FUNCTION public.record_mining_day(
  p_user_id UUID,
  p_day_key TEXT,
  p_timezone TEXT DEFAULT 'UTC'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_streak_record RECORD;
  v_yesterday_key TEXT;
  v_result JSONB;
  v_new_streak INTEGER;
  v_old_streak INTEGER;
  v_is_consecutive BOOLEAN;
  v_is_same_day BOOLEAN;
  v_missed_day TEXT;
  v_grace_deadline TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Calculate yesterday in the given timezone
  v_yesterday_key := to_char((now() AT TIME ZONE p_timezone - interval '1 day'), 'YYYY-MM-DD');
  
  -- Lock the user's streak record for update (prevents race conditions)
  SELECT * INTO v_streak_record
  FROM user_streaks
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  -- Create record if doesn't exist
  IF v_streak_record IS NULL THEN
    INSERT INTO user_streaks (
      user_id, 
      current_streak_days, 
      mining_streak_best, 
      last_mined_day_key,
      timezone,
      streak_status,
      last_activity_at
    ) VALUES (
      p_user_id, 
      1, 
      1, 
      p_day_key,
      p_timezone,
      'full',
      now()
    )
    RETURNING * INTO v_streak_record;
    
    -- Log the event
    INSERT INTO streak_events (user_id, streak_type, event_date, event_source, meta)
    VALUES (p_user_id, 'mining', p_day_key, 'checkin', '{"action": "new_streak", "streak": 1}'::jsonb)
    ON CONFLICT (user_id, streak_type, event_date) DO NOTHING;
    
    RETURN jsonb_build_object(
      'success', true,
      'action', 'started',
      'streak', 1,
      'best_streak', 1,
      'message', 'Streak started!'
    );
  END IF;
  
  v_old_streak := COALESCE(v_streak_record.current_streak_days, 0);
  v_is_same_day := v_streak_record.last_mined_day_key = p_day_key;
  v_is_consecutive := v_streak_record.last_mined_day_key = v_yesterday_key;
  
  -- CASE 1: Already mined today - no change
  IF v_is_same_day THEN
    RETURN jsonb_build_object(
      'success', true,
      'action', 'already_mined',
      'streak', v_old_streak,
      'best_streak', COALESCE(v_streak_record.mining_streak_best, v_old_streak),
      'message', 'Already mined today'
    );
  END IF;
  
  -- CASE 2: Consecutive day - increment streak
  IF v_is_consecutive THEN
    v_new_streak := v_old_streak + 1;
    
    UPDATE user_streaks SET
      current_streak_days = v_new_streak,
      mining_streak_best = GREATEST(COALESCE(mining_streak_best, 0), v_new_streak),
      last_mined_day_key = p_day_key,
      missed_day_key = NULL,
      grace_deadline = NULL,
      streak_before_break = 0,
      streak_status = 'full',
      last_activity_at = now(),
      updated_at = now()
    WHERE user_id = p_user_id;
    
    -- Log the event
    INSERT INTO streak_events (user_id, streak_type, event_date, event_source, meta)
    VALUES (p_user_id, 'mining', p_day_key, 'checkin', jsonb_build_object('action', 'increment', 'streak', v_new_streak))
    ON CONFLICT (user_id, streak_type, event_date) DO NOTHING;
    
    RETURN jsonb_build_object(
      'success', true,
      'action', 'incremented',
      'streak', v_new_streak,
      'best_streak', GREATEST(COALESCE(v_streak_record.mining_streak_best, 0), v_new_streak),
      'message', format('%s-day streak!', v_new_streak)
    );
  END IF;
  
  -- CASE 3: Missed at least one day - streak breaks
  v_missed_day := v_yesterday_key;
  v_grace_deadline := now() + interval '24 hours';
  
  UPDATE user_streaks SET
    streak_before_break = v_old_streak,
    missed_day_key = v_missed_day,
    grace_deadline = v_grace_deadline,
    current_streak_days = 1, -- Reset to 1 for today
    last_mined_day_key = p_day_key,
    streak_status = 'broken',
    last_activity_at = now(),
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Log the break event
  INSERT INTO streak_events (user_id, streak_type, event_date, event_source, meta)
  VALUES (p_user_id, 'mining', p_day_key, 'break', jsonb_build_object('action', 'streak_reset', 'old_streak', v_old_streak))
  ON CONFLICT (user_id, streak_type, event_date) DO NOTHING;
  
  RETURN jsonb_build_object(
    'success', true,
    'action', 'reset',
    'streak', 1,
    'old_streak', v_old_streak,
    'best_streak', COALESCE(v_streak_record.mining_streak_best, v_old_streak),
    'can_recover', true,
    'grace_deadline', v_grace_deadline,
    'message', format('Streak lost! You had %s days. Recover within 24 hours.', v_old_streak)
  );
END;
$$;

-- 5. Create function for streak recovery
CREATE OR REPLACE FUNCTION public.recover_mining_streak(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_streak_record RECORD;
  v_restored_streak INTEGER;
BEGIN
  -- Lock the record
  SELECT * INTO v_streak_record
  FROM user_streaks
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  IF v_streak_record IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'No streak record found');
  END IF;
  
  -- Check if recovery is available
  IF v_streak_record.streak_before_break IS NULL OR v_streak_record.streak_before_break < 1 THEN
    RETURN jsonb_build_object('success', false, 'error', 'No streak to recover');
  END IF;
  
  -- Check if already recovered for this missed day
  IF v_streak_record.recovery_used_for_day_key = v_streak_record.missed_day_key THEN
    RETURN jsonb_build_object('success', false, 'error', 'Already used recovery for this break');
  END IF;
  
  -- Check grace deadline
  IF v_streak_record.grace_deadline IS NULL OR now() > v_streak_record.grace_deadline THEN
    RETURN jsonb_build_object('success', false, 'error', 'Recovery window expired');
  END IF;
  
  v_restored_streak := v_streak_record.streak_before_break;
  
  -- Restore the streak
  UPDATE user_streaks SET
    current_streak_days = v_restored_streak,
    recovery_used_for_day_key = v_streak_record.missed_day_key,
    recovery_count = COALESCE(recovery_count, 0) + 1,
    missed_day_key = NULL,
    grace_deadline = NULL,
    streak_before_break = 0,
    streak_status = 'full',
    last_recovery_used_at = now(),
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Log recovery event
  INSERT INTO streak_events (user_id, streak_type, event_date, event_source, meta)
  VALUES (
    p_user_id, 
    'mining', 
    to_char(now(), 'YYYY-MM-DD'), 
    'recovery', 
    jsonb_build_object('restored_streak', v_restored_streak, 'missed_day', v_streak_record.missed_day_key)
  )
  ON CONFLICT (user_id, streak_type, event_date) DO UPDATE 
  SET meta = jsonb_build_object('restored_streak', v_restored_streak, 'recovered_at', now());
  
  RETURN jsonb_build_object(
    'success', true,
    'action', 'recovered',
    'streak', v_restored_streak,
    'best_streak', v_streak_record.mining_streak_best,
    'message', format('Streak recovered! Back to %s days.', v_restored_streak)
  );
END;
$$;

-- 6. Create function to get streak status
CREATE OR REPLACE FUNCTION public.get_streak_status(
  p_user_id UUID,
  p_timezone TEXT DEFAULT 'UTC'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_streak RECORD;
  v_today TEXT;
  v_yesterday TEXT;
  v_status TEXT;
  v_can_recover BOOLEAN := false;
  v_grace_remaining_ms BIGINT := 0;
BEGIN
  v_today := to_char(now() AT TIME ZONE p_timezone, 'YYYY-MM-DD');
  v_yesterday := to_char((now() AT TIME ZONE p_timezone - interval '1 day'), 'YYYY-MM-DD');
  
  SELECT * INTO v_streak FROM user_streaks WHERE user_id = p_user_id;
  
  IF v_streak IS NULL THEN
    RETURN jsonb_build_object(
      'streak', 0,
      'best_streak', 0,
      'status', 'none',
      'mined_today', false,
      'can_recover', false
    );
  END IF;
  
  -- Determine status
  IF v_streak.last_mined_day_key = v_today THEN
    v_status := 'full';
  ELSIF v_streak.last_mined_day_key = v_yesterday THEN
    v_status := 'at_risk';
  ELSE
    v_status := 'broken';
  END IF;
  
  -- Check recovery availability
  IF v_streak.streak_before_break > 0 
     AND v_streak.grace_deadline IS NOT NULL 
     AND now() < v_streak.grace_deadline
     AND (v_streak.recovery_used_for_day_key IS NULL OR v_streak.recovery_used_for_day_key != v_streak.missed_day_key)
  THEN
    v_can_recover := true;
    v_grace_remaining_ms := EXTRACT(EPOCH FROM (v_streak.grace_deadline - now())) * 1000;
  END IF;
  
  RETURN jsonb_build_object(
    'streak', COALESCE(v_streak.current_streak_days, 0),
    'best_streak', COALESCE(v_streak.mining_streak_best, 0),
    'status', v_status,
    'mined_today', v_streak.last_mined_day_key = v_today,
    'last_mined_day', v_streak.last_mined_day_key,
    'can_recover', v_can_recover,
    'streak_before_break', COALESCE(v_streak.streak_before_break, 0),
    'grace_remaining_ms', v_grace_remaining_ms,
    'freezes_available', COALESCE(v_streak.streak_freezes_available, 0),
    'recovery_count', COALESCE(v_streak.recovery_count, 0)
  );
END;
$$;

-- 7. Grant execute permissions
GRANT EXECUTE ON FUNCTION public.record_mining_day TO authenticated;
GRANT EXECUTE ON FUNCTION public.recover_mining_streak TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_streak_status TO authenticated;