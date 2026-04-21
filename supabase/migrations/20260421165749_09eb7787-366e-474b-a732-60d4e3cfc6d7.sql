CREATE OR REPLACE FUNCTION public.get_leaderboard_regional(
  p_season_month text,
  p_country text,
  p_limit int DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  regional_rank int,
  global_rank int,
  country text,
  continent text,
  total_mined numeric,
  mining_rate numeric,
  co2_offset numeric,
  full_name text,
  first_name text,
  avatar_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    lc.id,
    lc.user_id,
    lc.regional_rank,
    lc.global_rank,
    lc.country,
    lc.continent,
    lc.total_mined,
    lc.mining_rate,
    lc.co2_offset,
    p.full_name,
    p.first_name,
    p.avatar_url
  FROM public.leaderboard_current lc
  LEFT JOIN public.profiles p ON p.id = lc.user_id
  WHERE lc.season_month = p_season_month
    AND lc.country = p_country
    AND lc.regional_rank IS NOT NULL
  ORDER BY lc.regional_rank ASC
  LIMIT LEAST(GREATEST(p_limit, 1), 100);
$$;

GRANT EXECUTE ON FUNCTION public.get_leaderboard_regional(text, text, int) TO authenticated, anon;

-- Drop the unused public view created in the previous migration
DROP VIEW IF EXISTS public.leaderboard_public;