-- Create project_support_events table to track all support actions
CREATE TABLE IF NOT EXISTS public.project_support_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id text NOT NULL,
  supported_at timestamptz NOT NULL DEFAULT now(),
  ad_shown boolean NOT NULL DEFAULT false,
  reason text NOT NULL DEFAULT 'project_support'
);

-- Enable RLS on project_support_events
ALTER TABLE public.project_support_events ENABLE ROW LEVEL SECURITY;

-- RLS policies for project_support_events
CREATE POLICY "Users can insert their own support events"
ON public.project_support_events
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own support events"
ON public.project_support_events
FOR SELECT
USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_project_support_events_user_id ON public.project_support_events(user_id);
CREATE INDEX IF NOT EXISTS idx_project_support_events_supported_at ON public.project_support_events(supported_at DESC);

-- Create user_mining_boosts table for tracking active boosts
CREATE TABLE IF NOT EXISTS public.user_mining_boosts (
  user_id uuid PRIMARY KEY,
  boost_multiplier numeric NOT NULL DEFAULT 1.0,
  boost_expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on user_mining_boosts
ALTER TABLE public.user_mining_boosts ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_mining_boosts
CREATE POLICY "Users can view their own boost"
ON public.user_mining_boosts
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own boost"
ON public.user_mining_boosts
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own boost"
ON public.user_mining_boosts
FOR UPDATE
USING (auth.uid() = user_id);

-- Create RPC function to support project and apply boost
-- Boost model: Each support adds 30 minutes of 1.5x boost (stackable time)
CREATE OR REPLACE FUNCTION public.support_project_and_boost(
  p_project_id text,
  p_ad_shown boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id uuid;
  v_current_expires timestamptz;
  v_new_expires timestamptz;
  v_boost_duration interval := interval '30 minutes';
  v_boost_multiplier numeric := 1.5;
BEGIN
  -- Get authenticated user
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Insert support event
  INSERT INTO project_support_events (user_id, project_id, ad_shown, reason)
  VALUES (v_user_id, p_project_id, p_ad_shown, 'project_support');
  
  -- Get current boost expiry
  SELECT boost_expires_at INTO v_current_expires
  FROM user_mining_boosts
  WHERE user_id = v_user_id;
  
  -- Calculate new expiry (stack time if boost is still active)
  IF v_current_expires IS NOT NULL AND v_current_expires > now() THEN
    -- Boost is active, extend it
    v_new_expires := v_current_expires + v_boost_duration;
  ELSE
    -- No active boost, start fresh
    v_new_expires := now() + v_boost_duration;
  END IF;
  
  -- Upsert boost record
  INSERT INTO user_mining_boosts (user_id, boost_multiplier, boost_expires_at, updated_at)
  VALUES (v_user_id, v_boost_multiplier, v_new_expires, now())
  ON CONFLICT (user_id) DO UPDATE SET
    boost_multiplier = v_boost_multiplier,
    boost_expires_at = v_new_expires,
    updated_at = now();
  
  RETURN jsonb_build_object(
    'success', true,
    'boost_multiplier', v_boost_multiplier,
    'boost_expires_at', v_new_expires,
    'message', 'Boost activated! +50% mining speed for 30 minutes.'
  );
END;
$$;

-- Create RPC to get current boost status
CREATE OR REPLACE FUNCTION public.get_mining_boost_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id uuid;
  v_boost record;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'active', false,
      'multiplier', 1.0,
      'expires_at', null,
      'seconds_remaining', 0
    );
  END IF;
  
  SELECT * INTO v_boost
  FROM user_mining_boosts
  WHERE user_id = v_user_id;
  
  IF v_boost IS NULL OR v_boost.boost_expires_at IS NULL OR v_boost.boost_expires_at <= now() THEN
    RETURN jsonb_build_object(
      'active', false,
      'multiplier', 1.0,
      'expires_at', null,
      'seconds_remaining', 0
    );
  END IF;
  
  RETURN jsonb_build_object(
    'active', true,
    'multiplier', v_boost.boost_multiplier,
    'expires_at', v_boost.boost_expires_at,
    'seconds_remaining', EXTRACT(EPOCH FROM (v_boost.boost_expires_at - now()))::int
  );
END;
$$;