-- Security fix: Remove plaintext session_token column to prevent token exposure
-- The system should only store hashed tokens, never plaintext

-- First, update the trigger function to remove plaintext token handling
CREATE OR REPLACE FUNCTION public.hash_mining_session_token()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Only handle token hashing on insert/update when hash is provided
  IF NEW.session_token_hash IS NOT NULL THEN
    -- Token hash is already provided, keep it
    NEW.session_token_hash := NEW.session_token_hash;
  ELSIF OLD.session_token_hash IS NOT NULL THEN
    -- preserve existing hash if no new hash provided
    NEW.session_token_hash := OLD.session_token_hash;
  END IF;
  
  -- Always ensure no plaintext token is stored
  NEW.session_token := NULL;
  
  RETURN NEW;
END;
$function$;

-- Remove the plaintext session_token column entirely for security
ALTER TABLE public.mining_sessions DROP COLUMN IF EXISTS session_token;

-- Add a constraint to ensure session_token_hash is always present
ALTER TABLE public.mining_sessions 
ADD CONSTRAINT check_session_token_hash_not_empty 
CHECK (length(session_token_hash) > 0);

-- Update RLS policy to be more restrictive about hash access
DROP POLICY IF EXISTS "Users can read their sessions" ON public.mining_sessions;
CREATE POLICY "Users can read their sessions" ON public.mining_sessions
FOR SELECT USING (
  auth.uid() = user_id
);

-- Ensure only the user can update their own sessions
DROP POLICY IF EXISTS "Users can update their sessions" ON public.mining_sessions;  
CREATE POLICY "Users can update their sessions" ON public.mining_sessions
FOR UPDATE USING (
  auth.uid() = user_id
) WITH CHECK (
  auth.uid() = user_id
);