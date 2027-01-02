-- ECO native app: streak kept by any real activity, milestone/referral freezes
-- protect missed days, and friends' circles. Additive only: new column, new
-- functions, one trigger. Existing functions and data are left as they are.

ALTER TABLE public.user_streaks_simple
  ADD COLUMN IF NOT EXISTS tz text;

-- Core: count today for one user. Missed days are covered by freezes when the
-- user has enough; otherwise the streak starts again at 1. No ads, no payment.
CREATE OR REPLACE FUNCTION public._streak_touch(p_uid uuid, p_timezone text, p_source text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tz text := COALESCE(NULLIF(p_timezone, ''), 'Africa/Nairobi');
  v_today date;
  v_today_str text;
  r RECORD;
  v_missed int;
  v_new int;
  v_freezes int;
  v_used int := 0;
  v_milestone int := 0;
BEGIN
  BEGIN
    v_today := (now() AT TIME ZONE v_tz)::date;
  EXCEPTION WHEN others THEN
    v_tz := 'Africa/Nairobi';
    v_today := (now() AT TIME ZONE v_tz)::date;
  END;
  v_today_str := to_char(v_today, 'YYYY-MM-DD');

  INSERT INTO mining_checkins (user_id, day_key) VALUES (p_uid, v_today) ON CONFLICT DO NOTHING;

  SELECT * INTO r FROM user_streaks_simple WHERE user_id = p_uid FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO user_streaks_simple (user_id, current_streak_days, best_streak, last_mined_day_key, tz)
    VALUES (p_uid, 1, 1, v_today_str, v_tz);
    RETURN jsonb_build_object('current_streak_days', 1, 'freezes_used', 0, 'milestone_reached', 0, 'source', p_source);
  END IF;

  IF r.last_mined_day_key = v_today_str THEN
    UPDATE user_streaks_simple SET tz = v_tz WHERE user_id = p_uid AND tz IS DISTINCT FROM v_tz;
    RETURN jsonb_build_object('current_streak_days', r.current_streak_days, 'freezes_used', 0, 'milestone_reached', 0, 'source', p_source);
  END IF;

  v_freezes := COALESCE(r.streak_freezes_available, 0);
  IF r.last_mined_day_key IS NULL THEN
    v_missed := 0;
    v_new := COALESCE(r.current_streak_days, 0) + 1;
  ELSE
    v_missed := GREATEST(0, (v_today - r.last_mined_day_key::date) - 1);
    IF v_missed = 0 THEN
      v_new := COALESCE(r.current_streak_days, 0) + 1;
    ELSIF v_missed <= v_freezes THEN
      v_used := v_missed;
      v_new := COALESCE(r.current_streak_days, 0) + 1;
    ELSE
      v_new := 1;
    END IF;
  END IF;
  v_new := LEAST(v_new, 3650);

  IF v_new IN (7, 30, 100, 200, 365) THEN
    v_milestone := v_new;
  END IF;

  UPDATE user_streaks_simple SET
    current_streak_days = v_new,
    last_mined_day_key = v_today_str,
    is_broken = false,
    recovery_deadline = NULL,
    streak_freezes_available = LEAST(GREATEST(v_freezes - v_used, 0) + CASE WHEN v_milestone > 0 THEN 1 ELSE 0 END, 3),
    tz = v_tz,
    updated_at = now()
  WHERE user_id = p_uid;

  RETURN jsonb_build_object('current_streak_days', v_new, 'freezes_used', v_used, 'milestone_reached', v_milestone, 'source', p_source);
END; $$;

REVOKE ALL ON FUNCTION public._streak_touch(uuid, text, text) FROM PUBLIC, anon, authenticated;

-- Called by the app after a Daily earn session starts or an action is submitted.
CREATE OR REPLACE FUNCTION public.streak_checkin_activity(p_timezone text DEFAULT 'Africa/Nairobi', p_source text DEFAULT 'earn')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('error', 'Not authenticated'); END IF;
  IF p_source NOT IN ('earn', 'action', 'followup') THEN p_source := 'earn'; END IF;
  RETURN public._streak_touch(v_uid, p_timezone, p_source) || public.streak_status_simple(p_timezone);
END; $$;

GRANT EXECUTE ON FUNCTION public.streak_checkin_activity(text, text) TO authenticated;

-- A friend who joins through your invite counts as activity for you that day
-- and earns you one streak freeze (at most 3 held).
CREATE OR REPLACE FUNCTION public._referral_keeps_streak()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tz text;
BEGIN
  IF NEW.status IN ('signed_up', 'first_session_complete')
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status)
     AND (TG_OP = 'INSERT' OR OLD.status = 'clicked') THEN
    SELECT tz INTO v_tz FROM user_streaks_simple WHERE user_id = NEW.inviter_id;
    PERFORM public._streak_touch(NEW.inviter_id, COALESCE(v_tz, 'Africa/Nairobi'), 'referral');
    UPDATE user_streaks_simple
      SET streak_freezes_available = LEAST(COALESCE(streak_freezes_available, 0) + 1, 3)
      WHERE user_id = NEW.inviter_id;
  END IF;
  RETURN NEW;
EXCEPTION WHEN others THEN
  RETURN NEW; -- never block a sign-up because of the streak
END; $$;

DROP TRIGGER IF EXISTS trg_referral_keeps_streak ON public.referrals;
CREATE TRIGGER trg_referral_keeps_streak
  AFTER INSERT OR UPDATE OF status ON public.referrals
  FOR EACH ROW EXECUTE FUNCTION public._referral_keeps_streak();

-- Your circle: the friend who invited you and the friends you invited, with
-- first name, live streak and whether they have been active today. No email,
-- phone, balance or location is returned.
CREATE OR REPLACE FUNCTION public.get_circle_today()
RETURNS TABLE (friend_id uuid, first_name text, streak_days int, active_today boolean, is_inviter boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH me AS (SELECT auth.uid() AS uid),
  friends AS (
    SELECT r.invitee_id AS fid, false AS is_inviter, r.created_at
      FROM referrals r, me WHERE r.inviter_id = me.uid AND r.status <> 'clicked'
    UNION
    SELECT r.inviter_id AS fid, true AS is_inviter, r.created_at
      FROM referrals r, me WHERE r.invitee_id = me.uid AND r.status <> 'clicked'
  )
  SELECT f.fid,
         COALESCE(NULLIF(split_part(trim(p.first_name), ' ', 1), ''), 'Friend'),
         CASE WHEN s.last_mined_day_key IS NOT NULL
                   AND s.last_mined_day_key::date >= ((now() AT TIME ZONE COALESCE(s.tz, 'Africa/Nairobi'))::date - 1)
                   AND NOT COALESCE(s.is_broken, false)
              THEN s.current_streak_days ELSE 0 END,
         COALESCE(s.last_mined_day_key = to_char((now() AT TIME ZONE COALESCE(s.tz, 'Africa/Nairobi'))::date, 'YYYY-MM-DD'), false),
         f.is_inviter
  FROM friends f
  LEFT JOIN profiles p ON p.id = f.fid
  LEFT JOIN user_streaks_simple s ON s.user_id = f.fid
  WHERE (SELECT uid FROM me) IS NOT NULL
  ORDER BY f.is_inviter DESC, f.created_at DESC
  LIMIT 30;
$$;

GRANT EXECUTE ON FUNCTION public.get_circle_today() TO authenticated;
