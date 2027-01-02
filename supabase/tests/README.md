# SQL checks

These scripts run a migration in an in-memory Postgres (PGlite) against stand-in
tables and assert what it does. They never connect to a real database.

```
cd supabase/tests
npm install --no-save @electric-sql/pglite
node live_leaderboard_and_circle.test.mjs
```

| Script | Checks |
| --- | --- |
| live_leaderboard_and_circle.test.mjs | `supabase/migrations/20270102120000_live_leaderboard_and_ad_freeze.sql`: what the leaderboard counts, first names only, the 10-minute cache, one ad freeze a day with a cap of 3, and joining a circle by invite code with one inviter per person. |
