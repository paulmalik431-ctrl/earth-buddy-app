-- 1. INDEXES
CREATE INDEX IF NOT EXISTS idx_mining_sessions_user_status
  ON public.mining_sessions (user_id, status)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_mining_sessions_token_hash
  ON public.mining_sessions (session_token_hash);

CREATE INDEX IF NOT EXISTS idx_boosts_user_active
  ON public.boosts (user_id, expires_at);

CREATE INDEX IF NOT EXISTS idx_eco_balances_user
  ON public.eco_balances (user_id);

CREATE INDEX IF NOT EXISTS idx_transactions_user_created
  ON public.transactions (user_id, created_at DESC);

-- 2. ADVISORY LOCK helper
CREATE OR REPLACE FUNCTION public.try_lock_user_session(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN pg_try_advisory_xact_lock(hashtext(p_user_id::text)::bigint);
END;
$$;

GRANT EXECUTE ON FUNCTION public.try_lock_user_session(uuid) TO authenticated;

-- 3. LEADERBOARD MATERIALIZED VIEW
CREATE MATERIALIZED VIEW IF NOT EXISTS public.leaderboard_global_mv AS
  SELECT
    p.id,
    p.full_name,
    p.first_name,
    p.avatar_url,
    p.country,
    b.balance_points,
    RANK() OVER (ORDER BY b.balance_points DESC NULLS LAST) AS rank
  FROM public.profiles p
  INNER JOIN public.eco_balances b ON b.user_id = p.id
  WHERE b.balance_points > 0
  ORDER BY b.balance_points DESC
  LIMIT 2000;

CREATE UNIQUE INDEX IF NOT EXISTS idx_leaderboard_global_mv_id
  ON public.leaderboard_global_mv (id);

CREATE INDEX IF NOT EXISTS idx_leaderboard_global_mv_rank
  ON public.leaderboard_global_mv (rank);

GRANT SELECT ON public.leaderboard_global_mv TO authenticated;

-- Unschedule any prior copy then re-schedule (safe re-run)
DO $$
BEGIN
  PERFORM cron.unschedule('refresh-leaderboard-global');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'refresh-leaderboard-global',
  '*/15 * * * *',
  'REFRESH MATERIALIZED VIEW CONCURRENTLY public.leaderboard_global_mv'
);

-- 4. NOTIFICATION_EVENTS RLS
DROP POLICY IF EXISTS "System can insert notification events" ON public.notification_events;
DROP POLICY IF EXISTS "Users can insert their own notification events" ON public.notification_events;

CREATE POLICY "Users can insert their own notification events"
  ON public.notification_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);