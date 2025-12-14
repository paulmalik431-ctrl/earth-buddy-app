-- Insert a default mining config if none exists
INSERT INTO public.mining_configs (
  base_rate_per_hour,
  session_length_hours,
  streak_step_pct,
  streak_cap_pct,
  seasonal_multiplier,
  boost_multiplier,
  boost_duration_minutes,
  max_boosts_per_session,
  rewarded_cooldown_minutes,
  interstitial_freq_start,
  interstitial_freq_end,
  daily_cap_points,
  min_withdraw_points
)
SELECT 
  0.011415525,
  24,
  0.05,
  0.50,
  1.0,
  2.0,
  10,
  3,
  20,
  0.3,
  0.3,
  300,
  2000
WHERE NOT EXISTS (SELECT 1 FROM public.mining_configs LIMIT 1);

-- Allow authenticated users to read mining configs (needed for session start)
CREATE POLICY "Authenticated users can view configs"
ON public.mining_configs
FOR SELECT
USING (auth.uid() IS NOT NULL);