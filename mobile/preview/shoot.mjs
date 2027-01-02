// Screenshots of every ECO App screen, from the web build, with sample data.
//
//   npm run build     (exports the app for web into preview/dist)
//   npm run shoot     (writes PNGs into preview/shots)
//
// Nothing here touches the real backend: every request to Supabase is answered
// from the sample data below, and the "signed-in user" exists only in this
// browser. Use it to check a design change on all screens in under a minute.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = fileURLToPath(new URL('.', import.meta.url));
const DIST = join(here, 'dist');
const OUT = process.env.SHOTS_DIR ?? join(here, 'shots');
const REF = 'wihlzxhvqjjacictzzjb';
const UID = '11111111-1111-4111-8111-111111111111';
const only = process.argv.slice(2);

const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const ago = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString();

// About what a month of Daily earn comes to at the live rate (roughly 0.0013 a day).
const leaders = [
  ['Thabo', 'ZA', 0.0412], ['Priya', 'IN', 0.0399], ['Amina', 'KE', 0.0396], ['Lucas', 'BR', 0.0371], ['Sofía', 'MX', 0.0358],
  ['Budi', 'ID', 0.0331], ['Chidi', 'NG', 0.0297], ['Hana', 'JP', 0.0264], ['Omar', 'EG', 0.0211], ['Grace', 'GH', 0.0185],
].map(([first_name, country, earned], i) => ({ rank: i + 1, user_id: i === 2 ? UID : `u-${i}`, first_name, country, earned, is_me: i === 2 }));

// Three accounts: one mid-session, one with a session ready to collect, one brand new.
const scenarios = {
  running: {
    profile: { first_name: 'Amina', last_name: 'Otieno', country: 'KE', referral_code: 'AMINA7' },
    balance: 128.4062,
    session: { id: 's1', started_at: ago(7), ends_at: ago(-5), status: 'active', mining_session_number: 2, earned_points: null, boost_multiplier: 1 },
    rate: 0.000055,
    streak: { today_day_key: day(0), current_streak_days: 12, best_streak: 19, last_mined_day_key: day(0), is_broken: false, streak_freezes_available: 2 },
    checkins: [0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11].map((d) => ({ day_key: day(d) })),
    ledger: [
      // The shapes the backend really writes: type "earn" with meta.reason (or meta.source).
      { id: 'l1', amount: 0.00066, type: 'earn', created_at: ago(7), meta: { reason: 'end_session' } },
      { id: 'l2', amount: 0.00066, type: 'earn', created_at: ago(20), meta: { reason: 'end_session' } },
      { id: 'l3', amount: 100, type: 'earn', created_at: ago(70), meta: { reason: 'tree_planting_deposit' } },
      { id: 'l4', amount: 0.05, type: 'earn', created_at: ago(96), meta: { source: 'referral', tier: 'free' } },
      { id: 'l5', amount: 25, type: 'earn', created_at: ago(150), meta: { reason: 'tree_planting_verified' } },
      { id: 'l7', amount: 2, type: 'spend', created_at: ago(160), meta: { reason: 'streak_recovery' } },
      { id: 'l6', amount: 0.00061, type: 'earn', created_at: ago(170), meta: { reason: 'heartbeat' } },
    ],
    plantings: [
      { id: 'p1', status: 'pending', ecoin_awarded: 100, planted_at: ago(70), created_at: ago(70), followup_due_at: ago(-650), followup_submitted_at: null, rejection_reason: null },
      { id: 'p2', status: 'pending', ecoin_awarded: 100, planted_at: ago(450), created_at: ago(450), followup_due_at: ago(-270), followup_submitted_at: null, rejection_reason: null },
      { id: 'p3', status: 'verified', ecoin_awarded: 500, planted_at: ago(2400), created_at: ago(2400), followup_due_at: ago(1680), followup_submitted_at: ago(1690), rejection_reason: null },
      // the bookkeeping row the backend adds when a follow-up is accepted: must never show
      { id: 'p3m', status: 'verified', ecoin_awarded: 0, planted_at: ago(2400), created_at: ago(1690), followup_due_at: ago(1690), followup_submitted_at: null, rejection_reason: 'followup_marker:p3' },
      { id: 'p4', status: 'pending', ecoin_awarded: 100, planted_at: ago(740), created_at: ago(740), followup_due_at: ago(20), followup_submitted_at: null, rejection_reason: null },
    ],
    circle: [
      { friend_id: 'f1', first_name: 'Wanjiru', streak_days: 31, active_today: true, is_inviter: true },
      { friend_id: 'f2', first_name: 'Baraka', streak_days: 12, active_today: true, is_inviter: false },
      { friend_id: 'f3', first_name: 'Lucas', streak_days: 4, active_today: false, is_inviter: false },
      { friend_id: 'f4', first_name: 'Priya', streak_days: 0, active_today: false, is_inviter: false },
    ],
    leaders,
    adFreeze: 'ready',
  },
  ready: null,
  fresh: {
    profile: { first_name: 'Lucas', last_name: 'Almeida', country: 'BR', referral_code: 'LUCAS2' },
    balance: 0,
    session: null,
    rate: 0,
    streak: { today_day_key: day(0), current_streak_days: 0, best_streak: 0, last_mined_day_key: null, is_broken: false, streak_freezes_available: 0 },
    checkins: [],
    ledger: [],
    plantings: [],
    circle: [],
    leaders: leaders.map((l) => ({ ...l, is_me: false, user_id: `x-${l.rank}` })),
    adFreeze: 'ready',
  },
};
scenarios.ready = {
  ...scenarios.running,
  session: { ...scenarios.running.session, started_at: ago(12.5), ends_at: ago(0.5), mining_session_number: 1 },
  streak: { ...scenarios.running.streak, last_mined_day_key: day(-1), current_streak_days: 11 },
  checkins: scenarios.running.checkins.slice(1),
};

const ROUTES = {
  home: '/',
  earn: '/earn',
  impact: '/impact',
  community: '/community',
  wallet: '/wallet',
  settings: '/settings',
  ecoin: '/ecoin',
  tree: '/action/p2',
  welcome: '/welcome',
  setup: '/setup',
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };

function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = join(DIST, path);
    if (!existsSync(file) || !extname(file)) file = join(DIST, 'index.html');
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/** The sample answer for one Supabase request. */
function answer(url, method, headers, s, flags) {
  const u = new URL(url);
  const path = u.pathname;
  const q = u.searchParams;
  const single = (headers.accept ?? '').includes('vnd.pgrst.object');
  const rows = (list) => (single ? (list[0] ?? null) : list);
  if (path.startsWith('/auth/v1/')) return {};
  if (path.startsWith('/functions/v1/')) return { ok: true };
  if (path.endsWith('/rpc/streak_status_simple')) return s.streak;
  if (path.endsWith('/rpc/join_circle_by_code')) return { state: 'bad' };
  if (path.endsWith('/rpc/get_my_forest')) {
    return s.plantings
      .filter((p) => !String(p.rejection_reason ?? '').startsWith('followup_marker:'))
      .map(({ id, status, ecoin_awarded, planted_at, followup_due_at, followup_submitted_at }) => ({ id, status, ecoin_awarded, planted_at, followup_due_at, followup_submitted_at, gps_lat: -1.28, gps_lng: 36.82, photo_url: 'x' }));
  }
  if (path.endsWith('/rpc/get_circle_today')) return s.circle;
  if (path.endsWith('/rpc/ad_freeze_status')) return { state: s.adFreeze };
  if (path.endsWith('/rpc/get_leaderboard_live')) {
    const scope = flags.body?.p_scope;
    if (scope === 'friends') return s.circle.length ? s.leaders.filter((l) => l.is_me || l.rank % 3 === 0).map((l, i) => ({ ...l, rank: i + 1 })) : [];
    if (scope === 'country') return s.leaders.filter((l) => l.country === s.profile.country).map((l, i) => ({ ...l, rank: i + 1 }));
    return s.leaders;
  }
  if (path.includes('/rpc/')) return {};
  const table = path.split('/').pop();
  if (table === 'profiles') {
    if (flags.noProfile) return rows([{ first_name: null, last_name: null, country: null, referral_code: null }]);
    return rows([{ id: UID, ...s.profile }]);
  }
  if (table === 'eco_balances') return rows([{ balance_points: s.balance }]);
  if (table === 'eco_ledger') {
    if ((q.get('select') ?? '').startsWith('amount')) return s.ledger.filter((e) => Date.now() - Date.parse(e.created_at) < 18 * 3_600_000).map((e) => ({ amount: e.amount, type: e.type }));
    return s.ledger.slice(0, Number(q.get('limit') ?? 50));
  }
  if (table === 'planting_records') {
    const id = (q.get('id') ?? '').replace('eq.', '');
    return rows(id ? s.plantings.filter((p) => p.id === id) : s.plantings);
  }
  if (table === 'mining_sessions') return rows(s.session ? [s.session] : []);
  if (table === 'mining_checkins') return s.checkins;
  if (table === 'user_mining_status') return rows([{ mining_session_number: 1, mining_day_anchor_date: day(0) }]);
  if (table === 'referrals') return [];
  return single ? null : [];
}

async function shoot(browser, base, name, scenarioKey, route, flags = {}) {
  const s = scenarios[scenarioKey];
  const page = await browser.newPage();
  await page.setViewport({ width: 393, height: flags.full ? 1500 : 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const url = req.url();
    if (!url.includes(`${REF}.supabase.co`)) return req.continue();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
    if (req.method() === 'OPTIONS') return req.respond({ status: 204, headers: cors });
    let body;
    try {
      body = JSON.parse(req.postData() ?? 'null');
    } catch {
      body = null;
    }
    const data = answer(url, req.method(), req.headers(), s, { ...flags, body });
    // "today" answers like the live backend before the 2 Jan 2027 migration: the three new
    // functions do not exist, and the tree table refuses ordinary accounts.
    const pathOnly = new URL(req.url()).pathname;
    if (flags.today && /\/rpc\/(get_leaderboard_live|ad_freeze_status|grant_ad_streak_freeze|join_circle_by_code)$/.test(pathOnly)) {
      return req.respond({ status: 404, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) });
    }
    if (flags.today && pathOnly.endsWith('/planting_records')) {
      return req.respond({ status: 403, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ code: '42501', message: 'permission denied for function has_role' }) });
    }
    req.respond({ status: 200, headers: { ...cors, 'content-type': 'application/json', 'content-range': '0-0/0' }, body: JSON.stringify(data) });
  });
  const session = flags.signedOut
    ? null
    : {
        access_token: 'preview',
        token_type: 'bearer',
        expires_in: 31_536_000,
        expires_at: Math.floor(Date.now() / 1000) + 31_536_000,
        refresh_token: 'preview',
        user: { id: UID, aud: 'authenticated', email: 'amina@example.com', created_at: ago(2000), app_metadata: {}, user_metadata: {} },
      };
  await page.evaluateOnNewDocument(
    (ref, uid, sess, rate, seenWelcome) => {
      localStorage.clear();
      if (sess) localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(sess));
      localStorage.setItem('eco.lang', 'en');
      if (seenWelcome) localStorage.setItem(`eco.welcome.${uid}`, '1');
      if (rate) localStorage.setItem(`eco.earn.v2.${uid}`, JSON.stringify({ t: 'preview', rate }));
    },
    REF, UID, session, s.rate, !flags.firstRun,
  );
  await page.goto(`${base}${route}`, { waitUntil: 'networkidle0', timeout: 60_000 });
  await new Promise((r) => setTimeout(r, flags.wait ?? 1200));
  for (const step of flags.steps ?? []) {
    await step(page);
    await new Promise((r) => setTimeout(r, 500));
  }
  const file = join(OUT, `${name}.png`);
  await page.screenshot({ path: file });
  await page.close();
  return file;
}

const clickText = (text) => async (page) => {
  await page.evaluate((label) => {
    const el = [...document.querySelectorAll('[role=button],[role=tab],button,a')].find((e) => (e.textContent ?? '').trim() === label);
    el?.click();
  }, text);
};

const JOBS = [
  ['01-sign-in', 'fresh', '/sign-in', { signedOut: true }],
  ['02-setup', 'fresh', '/setup', { noProfile: true }],
  ['03-welcome-1', 'fresh', '/welcome', { firstRun: true }],
  ['04-welcome-2', 'fresh', '/welcome', { firstRun: true, steps: [clickText('Next')] }],
  ['05-welcome-3', 'fresh', '/welcome', { firstRun: true, steps: [clickText('Next'), clickText('Next')] }],
  ['10-home-new', 'fresh', ROUTES.home, { full: true }],
  ['11-home-running', 'running', ROUTES.home, { full: true }],
  ['12-home-ready', 'ready', ROUTES.home, {}],
  ['20-earn-running', 'running', ROUTES.earn, { full: true }],
  ['21-earn-ready', 'ready', ROUTES.earn, {}],
  ['22-earn-new', 'fresh', ROUTES.earn, {}],
  ['30-impact', 'running', ROUTES.impact, { full: true }],
  ['31-impact-new', 'fresh', ROUTES.impact, { full: true }],
  ['40-community', 'running', ROUTES.community, { full: true }],
  ['41-community-new', 'fresh', ROUTES.community, { full: true }],
  // The same account against the backend as it is today (no new functions yet).
  ['42-community-today', 'running', ROUTES.community, { full: true, today: true }],
  ['23-earn-today', 'running', ROUTES.earn, { full: true, today: true }],
  ['32-impact-today', 'running', ROUTES.impact, { full: true, today: true }],
  ['06-setup-today', 'fresh', '/setup', { noProfile: true, today: true }],
  ['50-wallet', 'running', ROUTES.wallet, { full: true }],
  ['60-tree', 'running', ROUTES.tree, {}],
  ['70-settings', 'running', ROUTES.settings, { full: true }],
  ['71-ecoin', 'running', ROUTES.ecoin, {}],
];

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
});
try {
  for (const [name, scenario, route, flags] of JOBS) {
    if (only.length && !only.some((o) => name.includes(o))) continue;
    const file = await shoot(browser, base, name, scenario, route, flags);
    console.log(file);
  }
} finally {
  await browser.close();
  server.close();
}
