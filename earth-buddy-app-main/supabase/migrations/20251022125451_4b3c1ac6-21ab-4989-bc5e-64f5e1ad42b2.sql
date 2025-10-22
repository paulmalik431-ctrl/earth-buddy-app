-- Update default value for streak days to start from 1
ALTER TABLE user_streaks 
ALTER COLUMN current_streak_days SET DEFAULT 1;

-- Update existing users who still have the old 365 default to start from 1
UPDATE user_streaks 
SET current_streak_days = 1 
WHERE current_streak_days = 365 
AND last_session_ended_at IS NULL;