-- Add country column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS country TEXT;

-- Add index for country searches
CREATE INDEX IF NOT EXISTS idx_profiles_country ON public.profiles(country);

-- Add comment to describe the column
COMMENT ON COLUMN public.profiles.country IS 'Two-letter ISO country code (e.g., US, GB, KE)';