-- Create leaderboard_current table for active season rankings
CREATE TABLE IF NOT EXISTS public.leaderboard_current (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  season_month TEXT NOT NULL, -- Format: YYYY-MM (e.g., "2025-01")
  total_mined NUMERIC NOT NULL DEFAULT 0,
  mining_rate NUMERIC NOT NULL DEFAULT 0,
  global_rank INTEGER,
  regional_rank INTEGER,
  continent TEXT,
  country TEXT,
  co2_offset NUMERIC NOT NULL DEFAULT 0, -- in tons
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, season_month)
);

-- Create leaderboard_archive table for past seasons
CREATE TABLE IF NOT EXISTS public.leaderboard_archive (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  season_month TEXT NOT NULL,
  total_mined NUMERIC NOT NULL DEFAULT 0,
  mining_rate NUMERIC NOT NULL DEFAULT 0,
  global_rank INTEGER,
  regional_rank INTEGER,
  continent TEXT,
  country TEXT,
  co2_offset NUMERIC NOT NULL DEFAULT 0,
  reward_boost NUMERIC DEFAULT 0,
  badge_earned TEXT,
  archived_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create continental_stats table for continental rankings
CREATE TABLE IF NOT EXISTS public.continental_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  season_month TEXT NOT NULL,
  continent TEXT NOT NULL,
  total_eco_mined NUMERIC NOT NULL DEFAULT 0,
  total_co2_offset NUMERIC NOT NULL DEFAULT 0,
  avg_mining_speed NUMERIC NOT NULL DEFAULT 0,
  leading_country TEXT,
  total_users INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(season_month, continent)
);

-- Create user_badges table for achievements
CREATE TABLE IF NOT EXISTS public.user_badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL, -- 'diamond', 'platinum', 'gold', 'silver', 'eco_impact_trophy'
  badge_name TEXT NOT NULL,
  season_earned TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_type, season_earned)
);

-- Enable RLS on all tables
ALTER TABLE public.leaderboard_current ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_archive ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.continental_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

-- RLS Policies for leaderboard_current
CREATE POLICY "Users can view all current leaderboard entries"
  ON public.leaderboard_current
  FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own leaderboard entry"
  ON public.leaderboard_current
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own leaderboard entry"
  ON public.leaderboard_current
  FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for leaderboard_archive
CREATE POLICY "Users can view all archived leaderboard entries"
  ON public.leaderboard_archive
  FOR SELECT
  USING (true);

-- RLS Policies for continental_stats
CREATE POLICY "Everyone can view continental stats"
  ON public.continental_stats
  FOR SELECT
  USING (true);

-- RLS Policies for user_badges
CREATE POLICY "Users can view all badges"
  ON public.user_badges
  FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own badges"
  ON public.user_badges
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_leaderboard_current_season ON public.leaderboard_current(season_month);
CREATE INDEX IF NOT EXISTS idx_leaderboard_current_global_rank ON public.leaderboard_current(global_rank);
CREATE INDEX IF NOT EXISTS idx_leaderboard_current_continent ON public.leaderboard_current(continent);
CREATE INDEX IF NOT EXISTS idx_leaderboard_archive_season ON public.leaderboard_archive(season_month);
CREATE INDEX IF NOT EXISTS idx_leaderboard_archive_user ON public.leaderboard_archive(user_id);
CREATE INDEX IF NOT EXISTS idx_continental_stats_season ON public.continental_stats(season_month);
CREATE INDEX IF NOT EXISTS idx_user_badges_user ON public.user_badges(user_id);

-- Create function to update leaderboard timestamps
CREATE OR REPLACE FUNCTION update_leaderboard_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for leaderboard_current
CREATE TRIGGER update_leaderboard_current_updated_at
  BEFORE UPDATE ON public.leaderboard_current
  FOR EACH ROW
  EXECUTE FUNCTION update_leaderboard_updated_at();

-- Create trigger for continental_stats
CREATE TRIGGER update_continental_stats_updated_at
  BEFORE UPDATE ON public.continental_stats
  FOR EACH ROW
  EXECUTE FUNCTION update_leaderboard_updated_at();