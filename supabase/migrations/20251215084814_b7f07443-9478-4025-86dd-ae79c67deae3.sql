-- Update check constraint to include project_fund boost type
ALTER TABLE public.boosts DROP CONSTRAINT IF EXISTS boosts_type_check;

ALTER TABLE public.boosts ADD CONSTRAINT boosts_type_check CHECK (type = ANY (ARRAY['referral'::text, 'streak'::text, 'lockup'::text, 'ad_support'::text, 'ad_reward'::text, 'project_fund'::text]));