-- Create atomic balance increment function to prevent race conditions
CREATE OR REPLACE FUNCTION public.increment_balance(
  p_user_id uuid,
  p_amount numeric
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO eco_balances (user_id, balance_points, lifetime_points)
  VALUES (p_user_id, p_amount, p_amount)
  ON CONFLICT (user_id) DO UPDATE SET
    balance_points = eco_balances.balance_points + EXCLUDED.balance_points,
    lifetime_points = eco_balances.lifetime_points + EXCLUDED.lifetime_points,
    updated_at = now();
END;
$$;

-- Prevent duplicate pending withdrawals at DB level
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_pending_withdrawal 
ON user_earnings (user_id) 
WHERE transaction_type = 'withdraw' AND status = 'pending';