
-- 1. eco_balances: remove user INSERT
DROP POLICY IF EXISTS "Users can upsert their balance via functions" ON public.eco_balances;

-- 2. eco_ledger: remove user INSERT
DROP POLICY IF EXISTS "Users can insert ledger via functions" ON public.eco_ledger;

-- 3. transactions: remove user INSERT (keep SELECT)
DROP POLICY IF EXISTS "Users can insert their own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Users can create their own transactions" ON public.transactions;

-- 4. boosts: remove user INSERT
DROP POLICY IF EXISTS "Users can insert their own boosts" ON public.boosts;

-- 5. user_mining_boosts: remove user INSERT/UPDATE
DROP POLICY IF EXISTS "Users can insert their own mining boosts" ON public.user_mining_boosts;
DROP POLICY IF EXISTS "Users can update their own mining boosts" ON public.user_mining_boosts;
DROP POLICY IF EXISTS "Users can insert their own boost" ON public.user_mining_boosts;
DROP POLICY IF EXISTS "Users can update their own boost" ON public.user_mining_boosts;

-- 6. user_usd_balances: remove user INSERT/UPDATE
DROP POLICY IF EXISTS "Users can insert their own balance" ON public.user_usd_balances;
DROP POLICY IF EXISTS "Users can update their own balance" ON public.user_usd_balances;
DROP POLICY IF EXISTS "Users can insert their own usd balance" ON public.user_usd_balances;
DROP POLICY IF EXISTS "Users can update their own usd balance" ON public.user_usd_balances;

-- 7. boost_subscriptions: remove user INSERT/UPDATE
DROP POLICY IF EXISTS "Users can insert their own subscription" ON public.boost_subscriptions;
DROP POLICY IF EXISTS "Users can update their own subscription" ON public.boost_subscriptions;

-- 8. leaderboard_current: remove user INSERT/UPDATE
DROP POLICY IF EXISTS "Users can insert their own leaderboard entry" ON public.leaderboard_current;
DROP POLICY IF EXISTS "Users can update their own leaderboard entry" ON public.leaderboard_current;

-- 9. phone_verifications: explicit deny policies (server-only via service role)
ALTER TABLE public.phone_verifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deny all client access to phone verifications" ON public.phone_verifications;
CREATE POLICY "Deny all client access to phone verifications"
  ON public.phone_verifications
  AS RESTRICTIVE
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);

-- 10. tree-plantings storage: admin DELETE policy
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'tree-plantings') THEN
    DROP POLICY IF EXISTS "Admins can delete tree planting files" ON storage.objects;
    CREATE POLICY "Admins can delete tree planting files"
      ON storage.objects
      FOR DELETE
      TO authenticated
      USING (bucket_id = 'tree-plantings' AND public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;
