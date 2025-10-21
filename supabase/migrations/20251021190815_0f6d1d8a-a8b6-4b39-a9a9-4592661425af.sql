-- Update the cap_streak_days function to use 365 instead of 1000
CREATE OR REPLACE FUNCTION public.cap_streak_days()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Ensure streak days never exceed 365 (the new maximum)
  IF NEW.current_streak_days > 365 THEN
    NEW.current_streak_days = 365;
  END IF;
  
  -- Ensure streak days never go below 0
  IF NEW.current_streak_days < 0 THEN
    NEW.current_streak_days = 0;
  END IF;
  
  RETURN NEW;
END;
$function$;
