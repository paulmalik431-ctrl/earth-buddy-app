-- Add tier column to boost_subscriptions to support 3-tier plans
ALTER TABLE public.boost_subscriptions
  ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'boost';

-- Constrain to known tiers
ALTER TABLE public.boost_subscriptions
  DROP CONSTRAINT IF EXISTS boost_subscriptions_tier_check;
ALTER TABLE public.boost_subscriptions
  ADD CONSTRAINT boost_subscriptions_tier_check
  CHECK (tier IN ('boost', 'pro', 'elite'));

-- Backfill any existing rows by amount_usd → tier
UPDATE public.boost_subscriptions
SET tier = CASE
  WHEN amount_usd >= 150 THEN 'elite'
  WHEN amount_usd >= 100 THEN 'pro'
  ELSE 'boost'
END
WHERE tier = 'boost';