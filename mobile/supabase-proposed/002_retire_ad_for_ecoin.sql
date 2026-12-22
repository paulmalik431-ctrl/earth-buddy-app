-- PROPOSED, NOT APPLIED. Run only AFTER the old Lovable/Median app is retired
-- from Google Play and no installed copy still calls these paths.
--
-- The old app pays ECOIN or restores streaks in exchange for watching ads
-- (Edge Function process-ad-reward, RPC streak_recover_by_ad). AdMob does not
-- allow cryptocurrency as an ad reward, so the new app never calls them.
-- Step 1 (database): stop the RPC from being callable by app users.

revoke execute on function public.streak_recover_by_ad(text) from authenticated, anon, public;

-- Step 2 (not SQL): delete the Edge Function from the Supabase dashboard or CLI:
--   supabase functions delete process-ad-reward --project-ref wihlzxhvqjjacictzzjb
