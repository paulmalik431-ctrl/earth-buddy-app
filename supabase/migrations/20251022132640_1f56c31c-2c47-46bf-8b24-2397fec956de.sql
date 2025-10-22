-- Add table to track ad support history for cooldown management
CREATE TABLE IF NOT EXISTS public.ad_support_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id TEXT,
  watched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reward_amount_ecoin NUMERIC DEFAULT 0.01,
  boost_created BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ad_support_history ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own ad support history"
ON public.ad_support_history
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ad support history"
ON public.ad_support_history
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create index for faster cooldown queries
CREATE INDEX idx_ad_support_history_user_watched 
ON public.ad_support_history(user_id, watched_at DESC);

-- Add helpful comment
COMMENT ON TABLE public.ad_support_history IS 'Tracks when users watch support ads to enforce cooldown periods and award bonuses';