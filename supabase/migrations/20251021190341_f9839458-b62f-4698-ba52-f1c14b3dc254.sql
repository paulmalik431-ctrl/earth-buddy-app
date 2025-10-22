-- Update streak system from 1000 days to 365 days
-- Change default streak days from 1000 to 365
ALTER TABLE public.user_streaks 
ALTER COLUMN current_streak_days SET DEFAULT 365;

-- Update existing records to 365 if they're at 1000 (fresh starts)
UPDATE public.user_streaks 
SET current_streak_days = 365 
WHERE current_streak_days = 1000;

-- Add last_session_ended_at to track when user's last session ended (for penalty tracking)
ALTER TABLE public.user_streaks 
ADD COLUMN IF NOT EXISTS last_session_ended_at timestamp with time zone;

-- Update mining_configs to change session length from 12 hours to 24 hours
UPDATE public.mining_configs 
SET session_length_hours = 24;

-- Add comment for documentation
COMMENT ON COLUMN public.user_streaks.current_streak_days IS 
'Days remaining to unlock $1000 seed capital. Starts at 365, decreases by 1 per successful 24-hour session';

COMMENT ON COLUMN public.user_streaks.last_session_ended_at IS 
'Timestamp when the last mining session ended. Used to track 24-hour penalty window';
