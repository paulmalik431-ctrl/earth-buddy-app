# Proposed backend changes for the new ECO App

Nothing in this folder has been applied. The new app's core flows (sign-in,
Daily earn, tree proof, wallet, circle) use the existing Supabase backend
unchanged.

The additive changes ECO App 3.1 can use are in
`supabase/migrations/20270102120000_live_leaderboard_and_ad_freeze.sql` (live
leaderboard, a streak freeze for a watched ad, joining a circle by code). Until
that file is applied the app simply leaves the leaderboard and the ad offer
out, and joins circles the earlier way.

| File | What it does | When |
| --- | --- | --- |
| 001_cosmetic_unlocks.sql | Superseded. ECO App 3.1 no longer gives badges for ads; a watched ad earns a streak freeze (see the migration above). | Do not apply |
| 002_retire_ad_for_ecoin.sql | Stops the old ad-for-ECOIN streak recovery and removes `process-ad-reward`. | After the old app is retired |

## Open decision (not written as SQL)

`submit_planting` credits the 100 ECOIN deposit to the balance as soon as a
photo is submitted, before any person reviews it. ECO's stated rule is that a
person approves every payout. Recommended: hold the deposit as "in review" and
credit it when a reviewer verifies the record. This changes live balances, so
it needs Miskel's sign-off and the reviewer flow in /admin/ops before it is
written and applied.

## How to apply (staging first)

1. Create or pick a staging Supabase project; apply the repo's migrations there.
2. Run 001 in the SQL editor; test "Watch an ad" in a development build.
3. Apply 001 to production (`wihlzxhvqjjacictzzjb`) only after that.
