-- ECO App 3.1: a leaderboard that is actually filled, a streak freeze for a
-- watched ad, and joining a friend's circle with their code. Additive only:
-- one new column, one new table, new functions. No existing function, row or
-- balance is changed by applying this file.
--
-- Why: leaderboard_current has had no writer since the old app, so the app's
-- leaderboard has been empty every month. The "watch an ad" reward in the
-- app pointed at a function that was never created. And invite codes are
-- now resolved on the server, with one inviter per person.

-- ---------------------------------------------------------------------------
-- 1. Streak freeze for a watched ad: one a day, at most 3 held (the same cap
--    the milestone and invite freezes use). A freeze is an in-app item only:
--    it has no cash value and never changes a balance.
-- ---------------------------------------------------------------------------
ALTER TABLE public.user_streaks_simple
  ADD COLUMN IF NOT EXISTS ad_freeze_day_key text;

CREATE OR REPLACE FUNCTION public._today_key(p_timezone text)
RETURNS text
LANGUAGE plpgsql STABLE SET search_path = public AS $$
BEGIN
  RETURN to_char((now() AT TIME ZONE COALESCE(NULLIF(p_timezone, ''), 'Africa/Nairobi'))::date, 'YYYY-MM-DD');
EXCEPTION WHEN others THEN
  RETURN to_char((now() AT TIME ZONE 'Africa/Nairobi')::date, 'YYYY-MM-DD');
END; $$;

-- What the app should show: 'ready' (an ad can earn a freeze now), 'used'
-- (today's has been taken), 'full' (already holding 3), 'off' (not signed in).
CREATE OR REPLACE FUNCTION public.ad_freeze_status(p_timezone text DEFAULT 'Africa/Nairobi')
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today text := public._today_key(p_timezone);
  v_freezes int;
  v_day text;
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('state', 'off', 'freezes', 0); END IF;
  SELECT COALESCE(streak_freezes_available, 0), ad_freeze_day_key INTO v_freezes, v_day
    FROM user_streaks_simple WHERE user_id = v_uid;
  v_freezes := COALESCE(v_freezes, 0);
  RETURN jsonb_build_object(
    'freezes', v_freezes,
    'state', CASE WHEN v_freezes >= 3 THEN 'full' WHEN v_day = v_today THEN 'used' ELSE 'ready' END
  );
END; $$;

CREATE OR REPLACE FUNCTION public.grant_ad_streak_freeze(p_timezone text DEFAULT 'Africa/Nairobi')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today text := public._today_key(p_timezone);
  v_freezes int;
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('error', 'Not authenticated', 'state', 'off'); END IF;

  INSERT INTO user_streaks_simple (user_id, current_streak_days, streak_freezes_available, ad_freeze_day_key)
  VALUES (v_uid, 0, 1, v_today)
  ON CONFLICT (user_id) DO UPDATE
    SET streak_freezes_available = COALESCE(user_streaks_simple.streak_freezes_available, 0) + 1,
        ad_freeze_day_key = v_today
    WHERE user_streaks_simple.ad_freeze_day_key IS DISTINCT FROM v_today
      AND COALESCE(user_streaks_simple.streak_freezes_available, 0) < 3
  RETURNING streak_freezes_available INTO v_freezes;

  IF v_freezes IS NULL THEN
    -- Nothing was granted: today's freeze was already taken, or the user holds 3.
    RETURN public.ad_freeze_status(p_timezone) || jsonb_build_object('granted', false);
  END IF;
  RETURN jsonb_build_object('granted', true, 'freezes', v_freezes, 'state', 'used');
END; $$;

REVOKE ALL ON FUNCTION public.ad_freeze_status(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.grant_ad_streak_freeze(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ad_freeze_status(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.grant_ad_streak_freeze(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 2. Live leaderboard for the current month: world, one country, or the
--    user's circle of friends.
--
--    What counts: Daily earn, plus invite bonuses where the old web app paid
--    one. Tree rewards are left out on purpose: one tree is worth far more
--    than a month of Daily earn, so a board that included them would only
--    ever rank trees. _lb_counts() names the ledger entries
--    that count, exactly as the backend writes them:
--      earn / reason end_session   Daily earn, when a session is collected
--      earn / reason heartbeat     Daily earn, the old web app's running credit
--      earn / source referral      an invite bonus
--
--    World and country boards are worked out at most once every 10 minutes
--    and kept in leaderboard_cache, so opening the screen is one small read.
--    Only a first name and a country are ever returned.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leaderboard_cache (
  scope text PRIMARY KEY,
  season_month text NOT NULL,
  payload jsonb NOT NULL DEFAULT '[]'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now()
);
-- No policies on purpose: only the SECURITY DEFINER function below reads or writes it.
ALTER TABLE public.leaderboard_cache ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public._lb_counts(p_type text, p_meta jsonb)
RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE(p_type, 'earn') = 'earn'
     AND (COALESCE(p_meta->>'reason', '') IN ('end_session', 'heartbeat')
          OR COALESCE(p_meta->>'source', '') = 'referral')
$$;

CREATE OR REPLACE FUNCTION public.get_leaderboard_live(
  p_scope text DEFAULT 'world',
  p_country text DEFAULT NULL,
  p_country_name text DEFAULT NULL,
  p_limit int DEFAULT 25
)
RETURNS TABLE (rank int, user_id uuid, first_name text, country text, earned numeric, is_me boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_month text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_start timestamptz := date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
  v_code text := upper(trim(COALESCE(p_country, '')));
  v_name text := lower(trim(COALESCE(p_country_name, '')));
  v_limit int := LEAST(GREATEST(COALESCE(p_limit, 25), 1), 100);
  v_key text;
  v_payload jsonb;
  v_fresh boolean := false;
BEGIN
  IF v_uid IS NULL THEN RETURN; END IF;

  IF p_scope = 'friends' THEN
    RETURN QUERY
    WITH circle AS (
      SELECT v_uid AS fid
      UNION
      SELECT r.invitee_id FROM referrals r WHERE r.inviter_id = v_uid AND r.status <> 'clicked'
      UNION
      SELECT r.inviter_id FROM referrals r WHERE r.invitee_id = v_uid AND r.status <> 'clicked'
    ),
    totals AS (
      SELECT c.fid,
             COALESCE(SUM(l.amount) FILTER (WHERE l.amount > 0 AND public._lb_counts(l.type, l.meta)), 0) AS total
      FROM circle c
      LEFT JOIN eco_ledger l ON l.user_id = c.fid AND l.created_at >= v_start
      GROUP BY c.fid
    )
    SELECT (row_number() OVER (ORDER BY t.total DESC, t.fid))::int,
           t.fid,
           COALESCE(NULLIF(split_part(trim(p.first_name), ' ', 1), ''), 'ECO member'),
           p.country,
           round(t.total, 6),
           t.fid = v_uid
    FROM totals t
    LEFT JOIN profiles p ON p.id = t.fid
    WHERE (SELECT count(*) FROM circle) > 1
    ORDER BY 1
    LIMIT v_limit;
    RETURN;
  END IF;

  v_key := CASE
    WHEN p_scope = 'country' AND (v_code <> '' OR v_name <> '') THEN 'country:' || COALESCE(NULLIF(v_code, ''), v_name)
    ELSE 'world'
  END;

  SELECT c.payload, (c.season_month = v_month AND c.computed_at > now() - interval '10 minutes')
    INTO v_payload, v_fresh
    FROM leaderboard_cache c WHERE c.scope = v_key;

  -- Recompute when stale, but only in one request at a time; the others use what is there.
  IF NOT COALESCE(v_fresh, false) AND pg_try_advisory_xact_lock(hashtext('eco_lb:' || v_key)) THEN
    SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.rank), '[]'::jsonb) INTO v_payload
    FROM (
      SELECT (row_number() OVER (ORDER BY t.total DESC, t.uid))::int AS rank,
             t.uid AS user_id,
             COALESCE(NULLIF(split_part(trim(p.first_name), ' ', 1), ''), 'ECO member') AS first_name,
             p.country,
             round(t.total, 6) AS earned
      FROM (
        SELECT l.user_id AS uid, SUM(l.amount) AS total
        FROM eco_ledger l
        WHERE l.created_at >= v_start
          AND l.amount > 0
          AND public._lb_counts(l.type, l.meta)
        GROUP BY l.user_id
      ) t
      JOIN profiles p ON p.id = t.uid
      WHERE v_key = 'world'
         OR (v_code <> '' AND upper(trim(COALESCE(p.country, ''))) = v_code)
         OR (v_name <> '' AND lower(trim(COALESCE(p.country, ''))) = v_name)
      ORDER BY t.total DESC, t.uid
      LIMIT 100
    ) x;

    INSERT INTO leaderboard_cache (scope, season_month, payload, computed_at)
    VALUES (v_key, v_month, v_payload, now())
    ON CONFLICT (scope) DO UPDATE
      SET season_month = EXCLUDED.season_month, payload = EXCLUDED.payload, computed_at = now();
  ELSIF v_payload IS NOT NULL AND NOT COALESCE(v_fresh, false) THEN
    -- Another request is recomputing. Last month's board is never shown as this month's.
    IF (SELECT c.season_month FROM leaderboard_cache c WHERE c.scope = v_key) <> v_month THEN
      v_payload := '[]'::jsonb;
    END IF;
  END IF;

  RETURN QUERY
  SELECT (e->>'rank')::int,
         (e->>'user_id')::uuid,
         e->>'first_name',
         e->>'country',
         (e->>'earned')::numeric,
         (e->>'user_id')::uuid = v_uid
  FROM jsonb_array_elements(COALESCE(v_payload, '[]'::jsonb)) e
  ORDER BY 1
  LIMIT v_limit;
END; $$;

REVOKE ALL ON FUNCTION public.get_leaderboard_live(text, text, text, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_live(text, text, text, int) TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Join a friend's circle with their invite code.
--
--    The code is looked up here, on the server, so it does not depend on what
--    one user may read of another's profile. A person has one inviter: a
--    second code is refused, and two friends cannot invite each other in a
--    loop. Only the friend's first name is returned. No ECOIN is involved;
--    the existing referrals trigger gives the inviter a streak day and a
--    freeze, exactly as it does for sign-ups recorded by the Edge Function.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.join_circle_by_code(p_code text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := upper(trim(COALESCE(p_code, '')));
  v_inviter uuid;
  v_name text;
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('state', 'error'); END IF;
  IF length(v_code) < 4 OR length(v_code) > 16 THEN RETURN jsonb_build_object('state', 'bad'); END IF;

  SELECT p.id, NULLIF(split_part(trim(p.first_name), ' ', 1), '') INTO v_inviter, v_name
    FROM profiles p
    WHERE p.referral_code = v_code OR p.referral_code = trim(p_code)
    LIMIT 1;
  IF v_inviter IS NULL THEN RETURN jsonb_build_object('state', 'bad'); END IF;
  IF v_inviter = v_uid THEN RETURN jsonb_build_object('state', 'own'); END IF;

  -- One join at a time per person, so two codes sent together cannot both land.
  PERFORM pg_advisory_xact_lock(hashtext('eco_join:' || v_uid::text));

  IF EXISTS (SELECT 1 FROM referrals r WHERE r.invitee_id = v_uid AND r.status <> 'clicked')
     OR EXISTS (SELECT 1 FROM referrals r WHERE r.inviter_id = v_uid AND r.invitee_id = v_inviter AND r.status <> 'clicked') THEN
    RETURN jsonb_build_object('state', 'already');
  END IF;

  INSERT INTO referrals (inviter_id, invitee_id, status)
  VALUES (v_inviter, v_uid, 'signed_up')
  ON CONFLICT (inviter_id, invitee_id) DO UPDATE
    SET status = 'signed_up', updated_at = now()
    WHERE referrals.status = 'clicked';

  -- The old web app also kept the inviter on its users table; keep that in step where it exists.
  BEGIN
    UPDATE public.users SET referred_by = v_inviter WHERE id = v_uid AND referred_by IS NULL;
  EXCEPTION WHEN others THEN
    NULL;
  END;

  RETURN jsonb_build_object('state', 'joined', 'first_name', v_name);
END; $$;

REVOKE ALL ON FUNCTION public.join_circle_by_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_circle_by_code(text) TO authenticated;
