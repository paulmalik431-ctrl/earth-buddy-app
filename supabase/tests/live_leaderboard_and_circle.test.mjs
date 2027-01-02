// Checks supabase/migrations/20270102120000_live_leaderboard_and_ad_freeze.sql.
// Runs the SQL in an in-memory Postgres (PGlite) with stand-in tables, so nothing
// touches a real database. From this folder:
//   npm install --no-save @electric-sql/pglite && node live_leaderboard_and_circle.test.mjs
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const MIGRATION = fileURLToPath(new URL('../migrations/20270102120000_live_leaderboard_and_ad_freeze.sql', import.meta.url));
const db = new PGlite();
const U = (n) => `00000000-0000-4000-8000-00000000000${n}`;
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid', true), '')::uuid $$;
  CREATE TABLE public.profiles (id uuid PRIMARY KEY, first_name text, country text, referral_code text UNIQUE);
  CREATE TABLE public.eco_ledger (id bigserial PRIMARY KEY, user_id uuid, amount numeric, type text, meta jsonb, created_at timestamptz DEFAULT now());
  CREATE TABLE public.referrals (id bigserial PRIMARY KEY, inviter_id uuid NOT NULL, invitee_id uuid NOT NULL, status text NOT NULL DEFAULT 'clicked' CHECK (status IN ('clicked','signed_up','first_session_complete')), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(inviter_id, invitee_id));
  CREATE TABLE public.user_streaks_simple (user_id uuid PRIMARY KEY, current_streak_days int NOT NULL DEFAULT 0, best_streak int, last_mined_day_key text,
    streak_freezes_available int, is_broken boolean, tz text, updated_at timestamptz NOT NULL DEFAULT now());
`);
await db.exec(readFileSync(MIGRATION, 'utf8'));
// run the migration twice: it must be safe to re-apply
await db.exec(readFileSync(MIGRATION, 'utf8'));
await db.exec(`
  INSERT INTO profiles VALUES ('${U(1)}','Amina Otieno','KE'),('${U(2)}','Thabo','South Africa'),('${U(3)}','  baraka ','kenya'),('${U(4)}',NULL,'BR'),('${U(5)}','Old','KE');
  INSERT INTO eco_ledger (user_id, amount, type, meta, created_at) VALUES
   ('${U(1)}', 0.0007, 'earn', '{"reason":"end_session"}', now()),
   ('${U(1)}', 0.0006, 'earn', '{"reason":"heartbeat"}', now()),
   ('${U(1)}', 100, 'earn', '{"reason":"tree_planting_deposit"}', now()),
   ('${U(1)}', 400, 'earn', '{"reason":"tree_planting_verified"}', now()),
   ('${U(1)}', 40, 'earn', '{"reason":"step_counter_5000"}', now()),
   ('${U(1)}', 7, 'earn', NULL, now()),
   ('${U(2)}', 0.0264, 'earn', '{"reason":"end_session"}', now()),
   ('${U(2)}', 5, 'spend', '{"reason":"streak_recovery"}', now()),
   ('${U(3)}', 0.05, 'earn', '{"source":"referral","tier":"free"}', now()),
   ('${U(4)}', 0.002, 'earn', '{"reason":"end_session"}', now()),
   ('${U(5)}', 999, 'earn', '{"reason":"end_session"}', now() - interval '40 days');
  INSERT INTO referrals (inviter_id, invitee_id, status) VALUES ('${U(1)}','${U(3)}','signed_up'), ('${U(2)}','${U(1)}','first_session_complete'), ('${U(1)}','${U(4)}','clicked');
`);
const as = async (n, sql) => { await db.exec(`SELECT set_config('test.uid', '${n ? U(n) : ''}', false)`); return (await db.query(sql)).rows; };
const show = (label, rows) => console.log(label, JSON.stringify(rows));
let fail = 0; const check = (name, ok) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) fail++; };

const world = await as(1, `SELECT * FROM get_leaderboard_live('world')`);
show('world', world);
check('world: 4 users this month, last month excluded', world.length === 4 && !world.some((r) => r.first_name === 'Old'));
check('world: order is invite bonus, then Daily earn totals', world.map((r) => Number(r.earned)).join() === '0.05,0.0264,0.002,0.0013');
check('world: tree rewards, old rewards, spends and unlabelled rows are not counted', Number(world.find((r) => r.is_me).earned) === 0.0013);
check('world: first name only, blank name has a fallback', world.some((r) => r.first_name === 'Amina') && world.some((r) => r.first_name === 'ECO member') && !world.some((r) => /Otieno/.test(r.first_name)));
const ke = await as(1, `SELECT * FROM get_leaderboard_live('country', 'KE', 'Kenya')`);
show('KE', ke);
check('country: matches code and typed name', ke.length === 2 && ke.every((r) => ['Amina', 'baraka'].includes(r.first_name)) && ke[0].rank === 1 && ke[1].rank === 2);
const friends = await as(1, `SELECT * FROM get_leaderboard_live('friends')`);
show('friends', friends);
check('friends: me + invitee + inviter, clicked excluded', friends.length === 3 && friends[0].first_name === 'baraka' && friends[2].is_me === true);
check('friends: none for a user with no circle', (await as(4, `SELECT * FROM get_leaderboard_live('friends')`)).length === 0);
check('anon gets nothing', (await as(0, `SELECT * FROM get_leaderboard_live('world')`)).length === 0);
await db.exec(`INSERT INTO eco_ledger (user_id, amount, type, meta) VALUES ('${U(4)}', 50, 'earn', '{"reason":"end_session"}')`);
check('cache: still the earlier board within 10 minutes', (await as(1, `SELECT * FROM get_leaderboard_live('world')`))[0].first_name === 'baraka');
await db.exec(`UPDATE leaderboard_cache SET computed_at = now() - interval '11 minutes'`);
check('cache: recomputed after 10 minutes', (await as(1, `SELECT * FROM get_leaderboard_live('world')`))[0].user_id === U(4));
check('limit respected', (await as(1, `SELECT * FROM get_leaderboard_live('world', NULL, NULL, 2)`)).length === 2);

show('status new', await as(1, `SELECT ad_freeze_status('Africa/Nairobi') s`));
const g1 = (await as(1, `SELECT grant_ad_streak_freeze('Africa/Nairobi') r`))[0].r; show('grant1', g1);
check('freeze: first grant gives 1', g1.granted === true && g1.freezes === 1 && g1.state === 'used');
const g2 = (await as(1, `SELECT grant_ad_streak_freeze('Africa/Nairobi') r`))[0].r; show('grant2', g2);
check('freeze: second grant same day refused', g2.granted === false && g2.freezes === 1 && g2.state === 'used');
await db.exec(`UPDATE user_streaks_simple SET ad_freeze_day_key = '2000-01-01', streak_freezes_available = 3 WHERE user_id = '${U(1)}'`);
const g3 = (await as(1, `SELECT grant_ad_streak_freeze('Africa/Nairobi') r`))[0].r; show('grant3', g3);
check('freeze: refused when holding 3', g3.granted === false && g3.state === 'full' && g3.freezes === 3);
await db.exec(`INSERT INTO user_streaks_simple (user_id, current_streak_days, streak_freezes_available) VALUES ('${U(2)}', 9, 2)`);
const g4 = (await as(2, `SELECT grant_ad_streak_freeze('Not/AZone') r`))[0].r; show('grant4', g4);
check('freeze: existing row 2 -> 3, bad timezone tolerated, streak untouched', g4.granted === true && g4.freezes === 3 && (await db.query(`SELECT current_streak_days d FROM user_streaks_simple WHERE user_id='${U(2)}'`)).rows[0].d === 9);
check('freeze: anon refused', (await as(0, `SELECT grant_ad_streak_freeze() r`))[0].r.state === 'off');

// ---- join a circle by invite code
const U2 = (n) => `00000000-0000-4000-8000-0000000000${n}`;
await db.exec(`
  INSERT INTO profiles VALUES ('${U2(11)}','Wanjiru Kamau','KE','WANJ1234'),('${U2(12)}','Budi','ID','BUDI5678'),('${U2(13)}','Sofia','MX','SOFI9012'),('${U2(14)}',NULL,'NG','CHID3456');
  INSERT INTO referrals (inviter_id, invitee_id, status) VALUES ('${U2(13)}','${U2(14)}','clicked');
`);
const asId = async (id, sql) => { await db.exec(`SELECT set_config('test.uid', '${id}', false)`); return (await db.query(sql)).rows; };
const j = async (id, code) => (await asId(id, `SELECT join_circle_by_code('${code}') r`))[0].r;
const count = async (where) => Number((await db.query(`SELECT count(*) c FROM referrals WHERE ${where}`)).rows[0].c);
check('join: unknown code', (await j(U2(12), 'NOPE0000')).state === 'bad');
check('join: too short or empty', (await j(U2(12), 'AB')).state === 'bad' && (await j(U2(12), '')).state === 'bad');
check('join: own code', (await j(U2(12), 'BUDI5678')).state === 'own');
const j1 = await j(U2(12), '  wanj1234 '); show('join1', j1);
check('join: lower case and spaces accepted, first name only', j1.state === 'joined' && j1.first_name === 'Wanjiru');
check('join: row recorded as signed_up', (await count(`inviter_id='${U2(11)}' AND invitee_id='${U2(12)}' AND status='signed_up'`)) === 1);
check('join: a second code is refused', (await j(U2(12), 'SOFI9012')).state === 'already' && (await count(`invitee_id='${U2(12)}'`)) === 1);
check('join: same code again is refused, no duplicate row', (await j(U2(12), 'WANJ1234')).state === 'already' && (await count(`invitee_id='${U2(12)}'`)) === 1);
check('join: friends cannot invite each other in a loop', (await j(U2(11), 'BUDI5678')).state === 'already' && (await count(`invitee_id='${U2(11)}'`)) === 0);
const j2 = await j(U2(14), 'SOFI9012'); show('join2', j2);
check('join: a clicked link becomes signed_up, not a second row', j2.state === 'joined' && (await count(`inviter_id='${U2(13)}' AND invitee_id='${U2(14)}'`)) === 1 && (await count(`invitee_id='${U2(14)}' AND status='signed_up'`)) === 1);
check('join: the inviter cannot then join their own invitee', (await j(U2(13), 'CHID3456')).state === 'already');
check('join: not signed in', (await asId('', `SELECT join_circle_by_code('WANJ1234') r`))[0].r.state === 'error');
// the old users table, where it exists, is kept in step and never blocks a join
await db.exec(`CREATE TABLE public.users (id uuid PRIMARY KEY, referred_by uuid); INSERT INTO users (id) VALUES ('${U2(13)}');`);
const j3 = await j(U2(13), 'WANJ1234');
check('join: users.referred_by filled when that table exists', j3.state === 'joined' && (await db.query(`SELECT referred_by r FROM users WHERE id='${U2(13)}'`)).rows[0].r === U2(11));
const circleOf11 = await asId(U2(11), `SELECT * FROM get_leaderboard_live('friends')`);
check('join: joined friends appear on the friends board', circleOf11.length === 3);
console.log(fail ? `${fail} FAILED` : 'ALL PASSED');
process.exit(fail ? 1 : 0);
