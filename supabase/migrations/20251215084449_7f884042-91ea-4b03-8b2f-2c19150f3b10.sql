-- Update check constraint to include ad_reward type as well
ALTER TABLE public.boosts DROP CONSTRAINT IF EXISTS boosts_type_check;

-- Add a new check constraint that includes all ad-related boost types
ALTER TABLE public.boosts ADD CONSTRAINT boosts_type_check CHECK (type = ANY (ARRAY['referral'::text, 'streak'::text, 'lockup'::text, 'ad_support'::text, 'ad_reward'::text]));