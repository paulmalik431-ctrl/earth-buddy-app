-- Create streak tracking table
CREATE TABLE public.user_streaks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  current_streak_days INTEGER NOT NULL DEFAULT 1000,
  streak_status TEXT NOT NULL DEFAULT 'full' CHECK (streak_status IN ('full', 'half_full', 'half_dead', 'dead')),
  last_ad_watched_at TIMESTAMP WITH TIME ZONE,
  last_activity_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  streak_started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  total_restorations INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own streak" 
ON public.user_streaks 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own streak" 
ON public.user_streaks 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own streak" 
ON public.user_streaks 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create function to update streak status based on activity
CREATE OR REPLACE FUNCTION public.update_streak_status()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  
  -- Update countdown daily
  IF NEW.streak_status = 'full' AND 
     NEW.last_activity_at < (now() - INTERVAL '24 hours') THEN
    NEW.current_streak_days = GREATEST(0, NEW.current_streak_days - 1);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic updates
CREATE TRIGGER update_user_streaks_updated_at
BEFORE UPDATE ON public.user_streaks
FOR EACH ROW
EXECUTE FUNCTION public.update_streak_status();

-- Create function to check and update streak status based on ad watching
CREATE OR REPLACE FUNCTION public.check_streak_decay()
RETURNS void AS $$
DECLARE
  streak_record RECORD;
BEGIN
  FOR streak_record IN 
    SELECT * FROM public.user_streaks 
    WHERE streak_status != 'dead'
  LOOP
    -- Check if 12 hours passed since last ad
    IF streak_record.last_ad_watched_at IS NULL OR 
       streak_record.last_ad_watched_at < (now() - INTERVAL '12 hours') THEN
      
      -- Determine new status based on current status and time elapsed
      IF streak_record.last_ad_watched_at IS NULL OR 
         streak_record.last_ad_watched_at < (now() - INTERVAL '24 hours') THEN
        -- 24+ hours without ad = dead
        UPDATE public.user_streaks 
        SET streak_status = 'dead'
        WHERE id = streak_record.id;
      ELSIF streak_record.last_ad_watched_at < (now() - INTERVAL '12 hours') THEN
        -- 12-24 hours without ad = half dead
        UPDATE public.user_streaks 
        SET streak_status = 'half_dead'
        WHERE id = streak_record.id;
      END IF;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;