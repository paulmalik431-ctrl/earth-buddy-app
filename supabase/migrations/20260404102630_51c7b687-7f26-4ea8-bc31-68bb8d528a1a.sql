
-- 1. Drop direct UPDATE policies on financial tables
DROP POLICY IF EXISTS "Users can update their balance" ON eco_balances;
DROP POLICY IF EXISTS "Users can update their own USD balance" ON user_usd_balances;
DROP POLICY IF EXISTS "Users can update their own boost" ON user_mining_boosts;

-- 2. Drop overly-permissive storage policies on payment-screenshots
DROP POLICY IF EXISTS "Allow payment screenshot access" ON storage.objects;
DROP POLICY IF EXISTS "Allow payment screenshot updates" ON storage.objects;
DROP POLICY IF EXISTS "Allow payment screenshot uploads" ON storage.objects;

-- 3. Fix user_accounts INSERT policy - block direct inserts (register_user is SECURITY DEFINER so bypasses RLS)
DROP POLICY IF EXISTS "Allow function registration" ON user_accounts;
CREATE POLICY "Block direct INSERT to user_accounts"
  ON user_accounts FOR INSERT
  WITH CHECK (false);

-- 4. Fix user_accounts UPDATE policy - replace spoofable session setting
DROP POLICY IF EXISTS "Users can update their own account" ON user_accounts;
CREATE POLICY "Block direct UPDATE to user_accounts"
  ON user_accounts FOR UPDATE
  USING (false);

-- 5. Fix boosts INSERT policy - restrict to own user_id
DROP POLICY IF EXISTS "System can insert boosts" ON boosts;
CREATE POLICY "Users can insert their own boosts"
  ON boosts FOR INSERT
  WITH CHECK (auth.uid() = user_id);
