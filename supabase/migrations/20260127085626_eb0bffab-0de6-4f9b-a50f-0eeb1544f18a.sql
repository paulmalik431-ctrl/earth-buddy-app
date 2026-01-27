-- =============================================
-- NOTIFICATIONS SYSTEM - COMPLETE DATA MODEL
-- =============================================

-- Table: user_mining_status (notification preferences + mining state)
CREATE TABLE IF NOT EXISTS public.user_mining_status (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Mining state
  is_mining BOOLEAN NOT NULL DEFAULT false,
  last_mining_started_at TIMESTAMPTZ,
  last_mining_ended_at TIMESTAMPTZ,
  mining_end_at TIMESTAMPTZ,
  last_checkin_day_key TEXT,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Nudge tracking (max 1 per 24h across all channels)
  last_nudge_sent_at TIMESTAMPTZ,
  last_nudge_channel TEXT, -- 'push', 'email', or 'sms'
  
  -- Notification preferences
  push_enabled BOOLEAN NOT NULL DEFAULT true,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  sms_enabled BOOLEAN NOT NULL DEFAULT false,
  
  -- Phone for SMS (E.164 format)
  phone_e164 TEXT,
  phone_verified BOOLEAN NOT NULL DEFAULT false,
  phone_verification_code TEXT,
  phone_verification_expires_at TIMESTAMPTZ,
  
  -- Timezone
  timezone TEXT NOT NULL DEFAULT 'Africa/Nairobi',
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: user_push_tokens (FCM/APNs tokens per user)
CREATE TABLE IF NOT EXISTS public.user_push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('android', 'ios', 'web')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Unique constraint: one token per user/token combo
  UNIQUE (user_id, token)
);

-- Table: notification_events (analytics logging)
CREATE TABLE IF NOT EXISTS public.notification_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  channel TEXT, -- 'push', 'email', 'sms'
  meta JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_mining_status_inactivity ON public.user_mining_status (
  last_activity_at, is_mining, last_nudge_sent_at
) WHERE is_mining = false;

CREATE INDEX IF NOT EXISTS idx_user_push_tokens_user ON public.user_push_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_notification_events_user ON public.notification_events (user_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.user_mining_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies: user_mining_status
CREATE POLICY "Users can view their own mining status"
  ON public.user_mining_status FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own mining status"
  ON public.user_mining_status FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own mining status"
  ON public.user_mining_status FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies: user_push_tokens
CREATE POLICY "Users can view their own push tokens"
  ON public.user_push_tokens FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own push tokens"
  ON public.user_push_tokens FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own push tokens"
  ON public.user_push_tokens FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own push tokens"
  ON public.user_push_tokens FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies: notification_events
CREATE POLICY "Users can view their own notification events"
  ON public.notification_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert notification events"
  ON public.notification_events FOR INSERT
  WITH CHECK (true);

-- Trigger to update updated_at
CREATE TRIGGER set_user_mining_status_updated_at
  BEFORE UPDATE ON public.user_mining_status
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Function to update mining status on session start
CREATE OR REPLACE FUNCTION public.update_mining_status_on_start()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_mining_status (
    user_id,
    is_mining,
    last_mining_started_at,
    mining_end_at,
    last_activity_at
  ) VALUES (
    NEW.user_id,
    true,
    NEW.started_at,
    NEW.ends_at,
    now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    is_mining = true,
    last_mining_started_at = NEW.started_at,
    mining_end_at = NEW.ends_at,
    last_activity_at = now(),
    updated_at = now();
  
  RETURN NEW;
END;
$$;

-- Trigger: auto-update mining status when session starts
CREATE TRIGGER trg_mining_session_started
  AFTER INSERT ON public.mining_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_mining_status_on_start();

-- Function to update mining status on session end
CREATE OR REPLACE FUNCTION public.update_mining_status_on_end()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only trigger when status changes to 'ended' or 'expired'
  IF NEW.status IN ('ended', 'expired') AND OLD.status = 'active' THEN
    UPDATE user_mining_status
    SET 
      is_mining = false,
      last_mining_ended_at = COALESCE(NEW.finished_at, now()),
      last_activity_at = now(),
      updated_at = now()
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger: auto-update mining status when session ends
CREATE TRIGGER trg_mining_session_ended
  AFTER UPDATE ON public.mining_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_mining_status_on_end();