-- Fix the hash_mining_session_token trigger to remove reference to dropped session_token column
-- The session_token column was dropped but the trigger still references it

DROP TRIGGER IF EXISTS hash_mining_session_token_trigger ON public.mining_sessions;

CREATE OR REPLACE FUNCTION public.hash_mining_session_token()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Only handle token hashing on insert/update when hash is provided
  IF NEW.session_token_hash IS NOT NULL THEN
    -- Token hash is already provided, keep it
    NEW.session_token_hash := NEW.session_token_hash;
  ELSIF TG_OP = 'UPDATE' AND OLD.session_token_hash IS NOT NULL THEN
    -- preserve existing hash if no new hash provided on update
    NEW.session_token_hash := OLD.session_token_hash;
  END IF;
  
  -- Note: session_token column no longer exists, no need to null it
  
  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER hash_mining_session_token_trigger
  BEFORE INSERT OR UPDATE ON public.mining_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.hash_mining_session_token();