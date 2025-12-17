-- Add new fields to user_streaks table for comprehensive streak system
ALTER TABLE public.user_streaks 
ADD COLUMN IF NOT EXISTS mining_streak_best integer NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS mining_streak_last_counted_date date,
ADD COLUMN IF NOT EXISTS impact_streak_current integer NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS impact_streak_best integer NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS impact_streak_last_counted_date date,
ADD COLUMN IF NOT EXISTS streak_freezes_available integer NOT NULL DEFAULT 0 CHECK (streak_freezes_available >= 0 AND streak_freezes_available <= 2),
ADD COLUMN IF NOT EXISTS last_recovery_used_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS timezone text DEFAULT 'UTC',
ADD COLUMN IF NOT EXISTS timezone_last_changed_at timestamp with time zone;

-- Add timezone to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS timezone text DEFAULT 'UTC',
ADD COLUMN IF NOT EXISTS timezone_last_changed_at timestamp with time zone;

-- Create streak_events table for audit trail
CREATE TABLE IF NOT EXISTS public.streak_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  streak_type text NOT NULL CHECK (streak_type IN ('mining', 'impact')),
  event_date date NOT NULL,
  event_source text NOT NULL CHECK (event_source IN ('checkin', 'gig', 'recovery', 'freeze_consumed', 'grace_window')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  meta jsonb
);

-- Enable RLS on streak_events
ALTER TABLE public.streak_events ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for streak_events
CREATE POLICY "Users can view their own streak events"
ON public.streak_events
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own streak events"
ON public.streak_events
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create unique constraint to prevent duplicate events per day per streak type
CREATE UNIQUE INDEX IF NOT EXISTS idx_streak_events_unique_daily 
ON public.streak_events (user_id, streak_type, event_date);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_streak_events_user_date 
ON public.streak_events (user_id, created_at DESC);

-- Update trigger to cap streak at 730 (2 years)
CREATE OR REPLACE FUNCTION public.cap_streak_days()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Cap mining streak at 730
  IF NEW.current_streak_days > 730 THEN
    NEW.current_streak_days = 730;
  END IF;
  IF NEW.current_streak_days < 0 THEN
    NEW.current_streak_days = 0;
  END IF;
  
  -- Cap impact streak at 730
  IF NEW.impact_streak_current > 730 THEN
    NEW.impact_streak_current = 730;
  END IF;
  IF NEW.impact_streak_current < 0 THEN
    NEW.impact_streak_current = 0;
  END IF;
  
  -- Update best streaks
  IF NEW.current_streak_days > NEW.mining_streak_best THEN
    NEW.mining_streak_best = NEW.current_streak_days;
  END IF;
  IF NEW.impact_streak_current > NEW.impact_streak_best THEN
    NEW.impact_streak_best = NEW.impact_streak_current;
  END IF;
  
  RETURN NEW;
END;
$$;