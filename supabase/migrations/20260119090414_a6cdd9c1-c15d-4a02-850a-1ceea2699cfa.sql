-- Migrate existing streak data from mining_streak_last_counted_date to last_mined_day
UPDATE public.user_streaks 
SET last_mined_day = mining_streak_last_counted_date::date
WHERE mining_streak_last_counted_date IS NOT NULL 
  AND last_mined_day IS NULL;