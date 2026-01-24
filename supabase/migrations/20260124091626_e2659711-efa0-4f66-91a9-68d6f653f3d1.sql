-- Add unique constraint on user_id for user_streaks table
-- This enables proper ON CONFLICT handling for upserts

-- First, create a unique index on user_id
CREATE UNIQUE INDEX IF NOT EXISTS user_streaks_user_id_unique 
ON public.user_streaks(user_id);

-- Add a unique constraint using the index
ALTER TABLE public.user_streaks 
ADD CONSTRAINT user_streaks_user_id_key UNIQUE USING INDEX user_streaks_user_id_unique;