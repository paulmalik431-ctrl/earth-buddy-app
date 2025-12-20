-- One-time fix: repair streak for users who have mining_streak_last_counted_date = today but current_streak_days = 0
UPDATE user_streaks 
SET 
  current_streak_days = 1,
  mining_streak_best = GREATEST(mining_streak_best, 1),
  updated_at = now()
WHERE mining_streak_last_counted_date = CURRENT_DATE 
  AND current_streak_days = 0;