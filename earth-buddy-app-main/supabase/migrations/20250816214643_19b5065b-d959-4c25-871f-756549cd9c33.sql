-- Fix security warnings by properly handling dependencies

-- Drop the trigger first, then function, then recreate both
DROP TRIGGER IF EXISTS update_user_streaks_updated_at ON public.user_streaks;
DROP FUNCTION IF EXISTS public.update_streak_status();

-- Recreate update_streak_status function with proper search_path
CREATE OR REPLACE FUNCTION public.update_streak_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  
  -- Update countdown daily
  IF NEW.streak_status = 'full' AND 
     NEW.last_activity_at < (now() - INTERVAL '24 hours') THEN
    NEW.current_streak_days = GREATEST(0, NEW.current_streak_days - 1);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER update_user_streaks_updated_at
BEFORE UPDATE ON public.user_streaks
FOR EACH ROW
EXECUTE FUNCTION public.update_streak_status();

-- Drop and recreate check_streak_decay function with proper search_path
DROP FUNCTION IF EXISTS public.check_streak_decay();
CREATE OR REPLACE FUNCTION public.check_streak_decay()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  streak_record RECORD;
BEGIN
  FOR streak_record IN 
    SELECT * FROM user_streaks 
    WHERE streak_status != 'dead'
  LOOP
    -- Check if 12 hours passed since last ad
    IF streak_record.last_ad_watched_at IS NULL OR 
       streak_record.last_ad_watched_at < (now() - INTERVAL '12 hours') THEN
      
      -- Determine new status based on current status and time elapsed
      IF streak_record.last_ad_watched_at IS NULL OR 
         streak_record.last_ad_watched_at < (now() - INTERVAL '24 hours') THEN
        -- 24+ hours without ad = dead
        UPDATE user_streaks 
        SET streak_status = 'dead'
        WHERE id = streak_record.id;
      ELSIF streak_record.last_ad_watched_at < (now() - INTERVAL '12 hours') THEN
        -- 12-24 hours without ad = half dead
        UPDATE user_streaks 
        SET streak_status = 'half_dead'
        WHERE id = streak_record.id;
      END IF;
    END IF;
  END LOOP;
END;
$$;