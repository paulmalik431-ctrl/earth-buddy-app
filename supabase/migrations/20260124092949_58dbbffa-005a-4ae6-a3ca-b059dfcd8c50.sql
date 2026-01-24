-- Create daily_supports table for one support per user per day
CREATE TABLE IF NOT EXISTS public.daily_supports (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day_key DATE NOT NULL,
  supported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day_key)
);

-- Enable RLS
ALTER TABLE public.daily_supports ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own support history"
  ON public.daily_supports FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own support"
  ON public.daily_supports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create support_status RPC
CREATE OR REPLACE FUNCTION public.support_status()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_today DATE;
  v_has_supported BOOLEAN;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'today_day_key', (NOW() AT TIME ZONE 'Africa/Nairobi')::DATE,
      'has_supported_today', false
    );
  END IF;
  
  v_today := (NOW() AT TIME ZONE 'Africa/Nairobi')::DATE;
  
  SELECT EXISTS (
    SELECT 1 FROM daily_supports
    WHERE user_id = v_user_id AND day_key = v_today
  ) INTO v_has_supported;
  
  RETURN json_build_object(
    'today_day_key', v_today,
    'has_supported_today', COALESCE(v_has_supported, false)
  );
END;
$$;

-- Create support_checkin RPC
CREATE OR REPLACE FUNCTION public.support_checkin()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_today DATE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  v_today := (NOW() AT TIME ZONE 'Africa/Nairobi')::DATE;
  
  -- Insert or do nothing if already exists
  INSERT INTO daily_supports (user_id, day_key)
  VALUES (v_user_id, v_today)
  ON CONFLICT (user_id, day_key) DO NOTHING;
  
  RETURN json_build_object(
    'today_day_key', v_today,
    'has_supported_today', true
  );
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.support_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.support_checkin() TO authenticated;