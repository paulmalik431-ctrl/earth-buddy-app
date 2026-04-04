
-- Boost subscriptions table for premium $100/month plans
CREATE TABLE IF NOT EXISTS public.boost_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  auto_renew boolean NOT NULL DEFAULT true,
  payment_method text NOT NULL DEFAULT 'crypto',
  amount_usd numeric NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.boost_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own subscription"
  ON public.boost_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own subscription"
  ON public.boost_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscription"
  ON public.boost_subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_boost_subscriptions_updated_at
  BEFORE UPDATE ON public.boost_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Function to check if user has active boost subscription
CREATE OR REPLACE FUNCTION public.has_active_boost(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.boost_subscriptions
    WHERE user_id = p_user_id
      AND status = 'active'
      AND expires_at > now()
  );
$$;
