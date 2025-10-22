-- Fix remaining security issues

-- Fix 1: Secure all functions with proper search_path
-- Update existing functions to have proper search_path settings
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update other security-critical functions
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_usd_balance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Update or insert user balance
  INSERT INTO user_usd_balances (user_id, available_balance, total_earned)
  VALUES (
    NEW.user_id, 
    CASE 
      WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
      WHEN NEW.transaction_type = 'withdraw' THEN -NEW.amount_usd
      ELSE 0
    END,
    CASE 
      WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
      ELSE 0
    END
  )
  ON CONFLICT (user_id) 
  DO UPDATE SET
    available_balance = user_usd_balances.available_balance + 
      CASE 
        WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
        WHEN NEW.transaction_type = 'withdraw' THEN -NEW.amount_usd
        ELSE 0
      END,
    total_earned = user_usd_balances.total_earned + 
      CASE 
        WHEN NEW.transaction_type = 'earn' THEN NEW.amount_usd
        ELSE 0
      END,
    total_withdrawn = user_usd_balances.total_withdrawn + 
      CASE 
        WHEN NEW.transaction_type = 'withdraw' THEN NEW.amount_usd
        ELSE 0
      END,
    updated_at = now();
    
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_streak_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  
  -- Update countdown daily
  IF NEW.streak_status = 'full' AND 
     NEW.last_activity_at < (now() - INTERVAL '24 hours') THEN
    NEW.current_streak_days = GREATEST(0, NEW.current_streak_days - 1);
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cap_streak_days()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Ensure streak days never exceed 1000 (the official maximum)
  IF NEW.current_streak_days > 1000 THEN
    NEW.current_streak_days = 1000;
  END IF;
  
  -- Ensure streak days never go below 0
  IF NEW.current_streak_days < 0 THEN
    NEW.current_streak_days = 0;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_mining_session_streak()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Only process if this is a session that's ending (status changing to 'ended')
  IF NEW.status = 'ended' AND OLD.status = 'active' THEN
    -- Check if session ran for at least 24 hours
    IF NEW.finished_at >= NEW.started_at + INTERVAL '24 hours' THEN
      -- Update the user's streak - deduct 1 day for successful 24-hour session
      UPDATE user_streaks 
      SET 
        current_streak_days = GREATEST(0, current_streak_days - 1),
        last_activity_at = now(),
        updated_at = now()
      WHERE user_id = NEW.user_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_streak_decay()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  streak_record RECORD;
BEGIN
  FOR streak_record IN 
    SELECT * FROM user_streaks 
    WHERE streak_status != 'dead'
  LOOP
    -- Check if 12 hours passed since last activity (mining or ad watch)
    IF streak_record.last_activity_at IS NULL OR 
       streak_record.last_activity_at < (now() - INTERVAL '12 hours') THEN
      
      -- Determine new status based on current status and time elapsed
      IF streak_record.last_activity_at IS NULL OR 
         streak_record.last_activity_at < (now() - INTERVAL '24 hours') THEN
        -- 24+ hours without activity = dead (penalty phase)
        UPDATE user_streaks 
        SET streak_status = 'dead', updated_at = now()
        WHERE id = streak_record.id;
      ELSIF streak_record.last_activity_at < (now() - INTERVAL '12 hours') THEN
        -- 12-24 hours without activity = half dead (warning phase)
        UPDATE user_streaks 
        SET streak_status = 'half_dead', updated_at = now()
        WHERE id = streak_record.id;
      END IF;
    END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.before_insert_mining_session()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  cfg record;
  overlapping int;
BEGIN
  SELECT * INTO cfg FROM mining_configs ORDER BY created_at DESC LIMIT 1;

  IF NEW.ends_at IS NULL THEN
    NEW.ends_at := coalesce(NEW.started_at, now()) + make_interval(hours => cfg.session_length_hours);
  END IF;

  SELECT count(*) INTO overlapping
  FROM mining_sessions s
  WHERE s.user_id = NEW.user_id AND s.status = 'active';

  IF overlapping > 0 THEN
    RAISE EXCEPTION 'Active session already exists for this user';
  END IF;

  RETURN NEW;
END;
$$;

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
  ELSIF OLD.session_token_hash IS NOT NULL THEN
    -- preserve existing hash if no new hash provided
    NEW.session_token_hash := OLD.session_token_hash;
  END IF;
  
  -- Always ensure no plaintext token is stored
  NEW.session_token := NULL;
  
  RETURN NEW;
END;
$$;