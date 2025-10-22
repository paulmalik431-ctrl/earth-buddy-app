-- Update the streak management system to work as a countdown from 1000 to 0
-- Add a new action for completing mining sessions and deducting days

-- First, let's update the database function to properly handle countdown logic
CREATE OR REPLACE FUNCTION public.complete_mining_session_streak()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only process if this is a session that's ending (status changing to 'ended')
  IF NEW.status = 'ended' AND OLD.status = 'active' THEN
    -- Check if session ran for at least 24 hours
    IF NEW.finished_at >= NEW.started_at + INTERVAL '24 hours' THEN
      -- Update the user's streak - deduct 1 day for successful 24-hour session
      UPDATE user_streaks 
      SET 
        current_streak_days = GREATEST(0, current_streak_days - 1),
        last_activity_at = now(),
        updated_at = now()
      WHERE user_id = NEW.user_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger for mining session completion
DROP TRIGGER IF EXISTS on_mining_session_complete ON mining_sessions;
CREATE TRIGGER on_mining_session_complete
  AFTER UPDATE ON mining_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.complete_mining_session_streak();

-- Update the check_streak_decay function to properly handle countdown logic
CREATE OR REPLACE FUNCTION public.check_streak_decay()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  streak_record RECORD;
BEGIN
  FOR streak_record IN 
    SELECT * FROM user_streaks 
    WHERE streak_status != 'dead'
  LOOP
    -- Check if 12 hours passed since last activity (mining or ad watch)
    IF streak_record.last_activity_at IS NULL OR 
       streak_record.last_activity_at < (now() - INTERVAL '12 hours') THEN
      
      -- Determine new status based on current status and time elapsed
      IF streak_record.last_activity_at IS NULL OR 
         streak_record.last_activity_at < (now() - INTERVAL '24 hours') THEN
        -- 24+ hours without activity = dead (penalty phase)
        UPDATE user_streaks 
        SET streak_status = 'dead', updated_at = now()
        WHERE id = streak_record.id;
      ELSIF streak_record.last_activity_at < (now() - INTERVAL '12 hours') THEN
        -- 12-24 hours without activity = half dead (warning phase)
        UPDATE user_streaks 
        SET streak_status = 'half_dead', updated_at = now()
        WHERE id = streak_record.id;
      END IF;
    END IF;
  END LOOP;
END;
$function$;

-- Ensure streak days are capped at 1000 maximum
CREATE OR REPLACE FUNCTION public.cap_streak_days()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Ensure streak days never exceed 1000 (the official maximum)
  IF NEW.current_streak_days > 1000 THEN
    NEW.current_streak_days = 1000;
  END IF;
  
  -- Ensure streak days never go below 0
  IF NEW.current_streak_days < 0 THEN
    NEW.current_streak_days = 0;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger to enforce streak day caps
DROP TRIGGER IF EXISTS enforce_streak_caps ON user_streaks;
CREATE TRIGGER enforce_streak_caps
  BEFORE UPDATE ON user_streaks
  FOR EACH ROW
  EXECUTE FUNCTION public.cap_streak_days();