-- Create referrals table
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_id UUID NOT NULL,
  invitee_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'clicked' CHECK (status IN ('clicked', 'signed_up', 'first_session_complete')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(inviter_id, invitee_id)
);

-- Create boosts table
CREATE TABLE IF NOT EXISTS public.boosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('referral', 'streak', 'lockup')),
  value NUMERIC NOT NULL DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add referral_code and referred_by to users table if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'referral_code') THEN
    ALTER TABLE public.users ADD COLUMN referral_code TEXT UNIQUE;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'referred_by') THEN
    ALTER TABLE public.users ADD COLUMN referred_by UUID;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'mining_rate') THEN
    ALTER TABLE public.users ADD COLUMN mining_rate NUMERIC DEFAULT 0.09;
  END IF;
END $$;

-- Generate random referral codes for existing users
UPDATE public.users 
SET referral_code = UPPER(SUBSTRING(MD5(id::text || RANDOM()::text) FROM 1 FOR 8))
WHERE referral_code IS NULL;

-- Enable RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boosts ENABLE ROW LEVEL SECURITY;

-- Referrals policies
CREATE POLICY "Users can view their referrals as inviter"
ON public.referrals FOR SELECT
USING (auth.uid() = inviter_id);

CREATE POLICY "Users can view their referrals as invitee"
ON public.referrals FOR SELECT
USING (auth.uid() = invitee_id);

CREATE POLICY "System can insert referrals"
ON public.referrals FOR INSERT
WITH CHECK (true);

CREATE POLICY "System can update referrals"
ON public.referrals FOR UPDATE
USING (true);

-- Boosts policies
CREATE POLICY "Users can view their own boosts"
ON public.boosts FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "System can insert boosts"
ON public.boosts FOR INSERT
WITH CHECK (true);

-- Triggers
CREATE OR REPLACE FUNCTION update_referrals_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_referrals_timestamp
BEFORE UPDATE ON public.referrals
FOR EACH ROW
EXECUTE FUNCTION update_referrals_updated_at();

-- Function to calculate effective mining rate
CREATE OR REPLACE FUNCTION calculate_mining_rate(user_id_param UUID)
RETURNS NUMERIC AS $$
DECLARE
  base_rate NUMERIC := 0.09;
  total_boost NUMERIC := 0;
  effective_rate NUMERIC;
BEGIN
  -- Sum all active boosts
  SELECT COALESCE(SUM(value), 0)
  INTO total_boost
  FROM public.boosts
  WHERE user_id = user_id_param
    AND (expires_at IS NULL OR expires_at > now());
  
  -- Cap total boost at 25%
  total_boost := LEAST(total_boost, 0.25);
  
  -- Calculate effective rate
  effective_rate := base_rate * (1 + total_boost);
  
  RETURN effective_rate;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;