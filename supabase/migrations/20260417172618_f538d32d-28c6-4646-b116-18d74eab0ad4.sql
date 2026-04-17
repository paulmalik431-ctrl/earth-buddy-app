-- 1. Upgrade user_streaks_simple columns
ALTER TABLE public.user_streaks_simple
  ADD COLUMN IF NOT EXISTS best_streak INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_broken BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recovery_deadline TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS streak_freezes_available INTEGER NOT NULL DEFAULT 0
    CHECK (streak_freezes_available >= 0 AND streak_freezes_available <= 3),
  ADD COLUMN IF NOT EXISTS recovery_count INTEGER NOT NULL DEFAULT 0;

-- Sync best_streak trigger
CREATE OR REPLACE FUNCTION public.sync_best_streak()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.current_streak_days > NEW.best_streak THEN
    NEW.best_streak := NEW.current_streak_days;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_sync_best_streak ON public.user_streaks_simple;
CREATE TRIGGER trg_sync_best_streak
  BEFORE INSERT OR UPDATE ON public.user_streaks_simple
  FOR EACH ROW EXECUTE FUNCTION public.sync_best_streak();

-- 2. streak_status_simple
CREATE OR REPLACE FUNCTION public.streak_status_simple(
  p_timezone text DEFAULT 'Africa/Nairobi'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today text;
  r RECORD;
  v_can_recover boolean;
  v_recovery_secs int := 0;
  v_at_risk boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  v_today := to_char((now() AT TIME ZONE p_timezone)::date, 'YYYY-MM-DD');

  SELECT * INTO r FROM user_streaks_simple WHERE user_id = v_uid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'today_day_key',          v_today,
      'current_streak_days',    0,
      'best_streak',            0,
      'last_mined_day_key',     NULL,
      'is_broken',              false,
      'can_recover',            false,
      'recovery_seconds_left',  0,
      'streak_freezes_available', 0,
      'at_risk',                false
    );
  END IF;

  v_can_recover := r.is_broken
    AND r.recovery_deadline IS NOT NULL
    AND now() < r.recovery_deadline;

  IF v_can_recover THEN
    v_recovery_secs := GREATEST(0,
      EXTRACT(EPOCH FROM (r.recovery_deadline - now()))::int);
  END IF;

  IF r.last_mined_day_key IS NOT NULL
    AND r.last_mined_day_key = to_char(
      ((now() AT TIME ZONE p_timezone)::date - 1), 'YYYY-MM-DD')
    AND r.last_mined_day_key <> v_today
  THEN
    v_at_risk := true;
  END IF;

  RETURN jsonb_build_object(
    'today_day_key',            v_today,
    'current_streak_days',      r.current_streak_days,
    'best_streak',              r.best_streak,
    'last_mined_day_key',       r.last_mined_day_key,
    'is_broken',                r.is_broken,
    'can_recover',              v_can_recover,
    'recovery_seconds_left',    v_recovery_secs,
    'streak_freezes_available', r.streak_freezes_available,
    'at_risk',                  v_at_risk
  );
END; $$;

-- 3. streak_checkin_simple
CREATE OR REPLACE FUNCTION public.streak_checkin_simple(
  p_timezone text DEFAULT 'Africa/Nairobi'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid       uuid := auth.uid();
  v_today     date;
  v_today_str text;
  v_yest_str  text;
  r           RECORD;
  v_diff      int;
  v_new_streak int;
  v_new_broken bool := false;
  v_new_deadline timestamptz := NULL;
  v_milestone int := 0;
  v_freezes_delta int := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  v_today     := (now() AT TIME ZONE p_timezone)::date;
  v_today_str := to_char(v_today, 'YYYY-MM-DD');
  v_yest_str  := to_char(v_today - 1, 'YYYY-MM-DD');

  INSERT INTO mining_checkins (user_id, day_key)
  VALUES (v_uid, v_today) ON CONFLICT DO NOTHING;

  SELECT * INTO r FROM user_streaks_simple
  WHERE user_id = v_uid FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO user_streaks_simple
      (user_id, current_streak_days, best_streak, last_mined_day_key)
    VALUES (v_uid, 1, 1, v_today_str);
    RETURN public.streak_status_simple(p_timezone);
  END IF;

  IF r.last_mined_day_key = v_today_str THEN
    RETURN public.streak_status_simple(p_timezone);
  END IF;

  IF r.last_mined_day_key IS NULL THEN
    v_diff := NULL;
  ELSE
    v_diff := v_today - r.last_mined_day_key::date;
  END IF;

  IF v_diff IS NULL OR v_diff = 1 THEN
    v_new_streak  := LEAST(COALESCE(r.current_streak_days, 0) + 1, 730);
    v_new_broken  := false;
    v_new_deadline := NULL;
  ELSIF v_diff = 2 AND NOT r.is_broken THEN
    v_new_streak   := r.current_streak_days;
    v_new_broken   := true;
    v_new_deadline := now() + interval '24 hours';
  ELSE
    v_new_streak   := 1;
    v_new_broken   := false;
    v_new_deadline := NULL;
  END IF;

  IF NOT v_new_broken THEN
    IF v_new_streak IN (7, 30, 100, 200, 365) THEN
      v_freezes_delta := 1;
      v_milestone     := v_new_streak;
    END IF;
  END IF;

  UPDATE user_streaks_simple SET
    current_streak_days       = v_new_streak,
    last_mined_day_key        = v_today_str,
    is_broken                 = v_new_broken,
    recovery_deadline         = v_new_deadline,
    streak_freezes_available  = LEAST(
      streak_freezes_available + v_freezes_delta, 3),
    updated_at                = now()
  WHERE user_id = v_uid;

  RETURN (public.streak_status_simple(p_timezone))
    || jsonb_build_object('milestone_reached', v_milestone);
END; $$;

-- 4. streak_recover_by_ad
CREATE OR REPLACE FUNCTION public.streak_recover_by_ad(
  p_timezone text DEFAULT 'Africa/Nairobi'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date;
  v_today_str text;
  r RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  v_today     := (now() AT TIME ZONE p_timezone)::date;
  v_today_str := to_char(v_today, 'YYYY-MM-DD');

  SELECT * INTO r FROM user_streaks_simple
  WHERE user_id = v_uid FOR UPDATE;

  IF NOT FOUND OR NOT r.is_broken THEN
    RETURN jsonb_build_object('error', 'Streak is not broken');
  END IF;
  IF r.recovery_deadline IS NULL OR now() > r.recovery_deadline THEN
    RETURN jsonb_build_object('error', 'Recovery window has expired');
  END IF;

  UPDATE user_streaks_simple SET
    current_streak_days      = current_streak_days + 1,
    last_mined_day_key       = v_today_str,
    is_broken                = false,
    recovery_deadline        = NULL,
    recovery_count           = recovery_count + 1,
    updated_at               = now()
  WHERE user_id = v_uid;

  INSERT INTO mining_checkins (user_id, day_key)
  VALUES (v_uid, v_today) ON CONFLICT DO NOTHING;

  RETURN (public.streak_status_simple(p_timezone))
    || jsonb_build_object('recovered', true, 'method', 'ad');
END; $$;

-- 5. streak_recover_by_ecoin
CREATE OR REPLACE FUNCTION public.streak_recover_by_ecoin(
  p_timezone text DEFAULT 'Africa/Nairobi'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date;
  v_today_str text;
  v_cost numeric := 0.1;
  v_balance numeric;
  r RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  v_today     := (now() AT TIME ZONE p_timezone)::date;
  v_today_str := to_char(v_today, 'YYYY-MM-DD');

  SELECT * INTO r FROM user_streaks_simple
  WHERE user_id = v_uid FOR UPDATE;

  IF NOT FOUND OR NOT r.is_broken THEN
    RETURN jsonb_build_object('error', 'Streak is not broken');
  END IF;
  IF r.recovery_deadline IS NULL OR now() > r.recovery_deadline THEN
    RETURN jsonb_build_object('error', 'Recovery window has expired');
  END IF;

  SELECT balance_points INTO v_balance
  FROM eco_balances WHERE user_id = v_uid;

  IF COALESCE(v_balance, 0) < v_cost THEN
    RETURN jsonb_build_object(
      'error', 'Insufficient ECOIN. Need 0.1 ECOIN to recover streak.');
  END IF;

  UPDATE eco_balances
  SET balance_points = balance_points - v_cost
  WHERE user_id = v_uid;

  INSERT INTO eco_ledger (user_id, type, amount, meta)
  VALUES (v_uid, 'spend', v_cost,
    jsonb_build_object('reason', 'streak_recovery'));

  UPDATE user_streaks_simple SET
    current_streak_days      = current_streak_days + 1,
    last_mined_day_key       = v_today_str,
    is_broken                = false,
    recovery_deadline        = NULL,
    recovery_count           = recovery_count + 1,
    updated_at               = now()
  WHERE user_id = v_uid;

  INSERT INTO mining_checkins (user_id, day_key)
  VALUES (v_uid, v_today) ON CONFLICT DO NOTHING;

  RETURN (public.streak_status_simple(p_timezone))
    || jsonb_build_object('recovered', true, 'method', 'ecoin',
                          'ecoin_spent', v_cost);
END; $$;

-- 6. streak_use_freeze
CREATE OR REPLACE FUNCTION public.streak_use_freeze(
  p_timezone text DEFAULT 'Africa/Nairobi'
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date;
  v_today_str text;
  r RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Not authenticated');
  END IF;

  v_today     := (now() AT TIME ZONE p_timezone)::date;
  v_today_str := to_char(v_today, 'YYYY-MM-DD');

  SELECT * INTO r FROM user_streaks_simple
  WHERE user_id = v_uid FOR UPDATE;

  IF NOT FOUND OR NOT r.is_broken THEN
    RETURN jsonb_build_object('error', 'Streak is not broken');
  END IF;
  IF r.streak_freezes_available < 1 THEN
    RETURN jsonb_build_object('error', 'No streak freezes available');
  END IF;
  IF r.recovery_deadline IS NULL OR now() > r.recovery_deadline THEN
    RETURN jsonb_build_object('error', 'Recovery window has expired');
  END IF;

  UPDATE user_streaks_simple SET
    current_streak_days       = current_streak_days + 1,
    last_mined_day_key        = v_today_str,
    is_broken                 = false,
    recovery_deadline         = NULL,
    streak_freezes_available  = streak_freezes_available - 1,
    updated_at                = now()
  WHERE user_id = v_uid;

  INSERT INTO mining_checkins (user_id, day_key)
  VALUES (v_uid, v_today) ON CONFLICT DO NOTHING;

  RETURN (public.streak_status_simple(p_timezone))
    || jsonb_build_object('recovered', true, 'method', 'freeze',
                          'freezes_remaining', r.streak_freezes_available - 1);
END; $$;

GRANT EXECUTE ON FUNCTION public.streak_recover_by_ad(text)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.streak_recover_by_ecoin(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.streak_use_freeze(text)       TO authenticated;
GRANT EXECUTE ON FUNCTION public.streak_status_simple(text)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.streak_checkin_simple(text)   TO authenticated;