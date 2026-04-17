-- Atomic session end: updates session + balance + ledger in one transaction
CREATE OR REPLACE FUNCTION public.end_mining_session_atomic(
  p_session_id uuid,
  p_user_id uuid,
  p_points_earned numeric,
  p_finished_at timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_balance numeric;
BEGIN
  UPDATE mining_sessions
  SET 
    status = 'ended',
    earned_points = p_points_earned,
    finished_at = p_finished_at,
    last_heartbeat = p_finished_at
  WHERE id = p_session_id 
    AND user_id = p_user_id 
    AND status = 'active';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'session_not_found_or_already_ended';
  END IF;
  
  INSERT INTO eco_balances (user_id, balance_points)
  VALUES (p_user_id, p_points_earned)
  ON CONFLICT (user_id) DO UPDATE
    SET balance_points = eco_balances.balance_points + EXCLUDED.balance_points;
  
  INSERT INTO eco_ledger (user_id, session_id, type, amount, meta)
  VALUES (p_user_id, p_session_id, 'earn', p_points_earned, 
          jsonb_build_object('reason', 'end_session', 'finished_at', p_finished_at));
  
  SELECT balance_points INTO v_new_balance
  FROM eco_balances WHERE user_id = p_user_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'new_balance', v_new_balance
  );
END;
$$;

CREATE INDEX IF NOT EXISTS idx_mining_sessions_token_hash 
  ON mining_sessions (session_token_hash);

CREATE INDEX IF NOT EXISTS idx_mining_sessions_user_status 
  ON mining_sessions (user_id, status) WHERE status = 'active';