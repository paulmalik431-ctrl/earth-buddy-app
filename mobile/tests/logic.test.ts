// Pure-logic tests for the ECO mobile app. No network, no React Native.
// Run: npm test   (node --test, TypeScript types stripped by Node itself)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEEDLING_BOX, seedlingShapes, seedlingSvg } from '../src/components/seedlingShapes.ts';
import { COUNTRIES, countryCode, countryFlag, countryName } from '../src/lib/countries.ts';
import { errorKey, proofErrorKey } from '../src/lib/errors.ts';
import { ecoin, hms, rate } from '../src/lib/format.ts';
import { earnedTotal, ledgerAmount, ledgerKey, ledgerKind } from '../src/lib/ledger.ts';
import { actedSince, isMarker, realTrees, treeCounts, treeStage, treeState } from '../src/lib/trees.ts';
import { badges, growthStage, lastSevenDays, liveStreak, MILESTONES, nextMilestone } from '../src/state/streak.ts';

test('liveStreak: counts only when active today or yesterday', () => {
  const base = { current_streak_days: 9, today_day_key: '2027-01-10' };
  assert.equal(liveStreak({ ...base, last_mined_day_key: '2027-01-10' }), 9);
  assert.equal(liveStreak({ ...base, last_mined_day_key: '2027-01-09' }), 9);
  assert.equal(liveStreak({ ...base, last_mined_day_key: '2027-01-08' }), 0, 'a skipped day shows zero, not the old number');
  assert.equal(liveStreak({ ...base, last_mined_day_key: '2027-01-10', is_broken: true }), 0);
  assert.equal(liveStreak({ ...base, last_mined_day_key: null }), 0);
  assert.equal(liveStreak(null), 0);
  assert.equal(liveStreak({ today_day_key: '2027-03-01', last_mined_day_key: '2027-02-28', current_streak_days: 3 }), 3, 'month boundary');
});

test('lastSevenDays: oldest first, today last, from real check-ins', () => {
  const days = lastSevenDays('2027-01-10', ['2027-01-10', '2027-01-08', '2026-12-30'], 1, true);
  assert.equal(days.length, 7);
  assert.equal(days[0].key, '2027-01-04');
  assert.equal(days[6].key, '2027-01-10');
  assert.equal(days[6].today, true);
  assert.deepEqual(days.filter((d) => d.active).map((d) => d.key), ['2027-01-08', '2027-01-10']);
  assert.equal(days[6].weekday, 0, '10 Jan 2027 is a Sunday');
});

test('lastSevenDays: without check-ins, the streak itself fills the days', () => {
  const notYetToday = lastSevenDays('2027-01-10', [], 3, false);
  assert.deepEqual(notYetToday.filter((d) => d.active).map((d) => d.key), ['2027-01-07', '2027-01-08', '2027-01-09']);
  const today = lastSevenDays('2027-01-10', [], 30, true);
  assert.equal(today.filter((d) => d.active).length, 7);
  assert.equal(lastSevenDays('2027-01-10', [], 0, false).filter((d) => d.active).length, 0);
});

test('nextMilestone: target, days left and share of the way', () => {
  assert.deepEqual(nextMilestone(0), { target: 7, from: 0, share: 0, left: 7 });
  assert.equal(nextMilestone(7).target, 30);
  assert.equal(nextMilestone(7).share, 0);
  const twelve = nextMilestone(12);
  assert.equal(twelve.left, 18);
  assert.ok(Math.abs(twelve.share - 5 / 23) < 1e-9);
  assert.equal(nextMilestone(400).share, 1);
  assert.equal(nextMilestone(400).left, 0);
  assert.deepEqual([...MILESTONES], [7, 30, 100, 200, 365], 'must match the server, which gives a freeze at each');
});

test('growthStage: a seed when idle, one stage an hour, full when ready', () => {
  assert.equal(growthStage(0.5, 'idle'), 0);
  assert.equal(growthStage(0.1, 'ready'), 12);
  assert.equal(growthStage(0, 'running'), 0.5, 'a running session always shows a shoot');
  assert.equal(growthStage(0.5, 'running'), 6);
  assert.equal(growthStage(7.1 / 12, 'running'), 7);
  assert.equal(growthStage(7.3 / 12, 'running'), 7.25, 'quarter steps');
  assert.equal(growthStage(2, 'running'), 12);
});

test('badges: earned only from what was really done', () => {
  const none = badges({ best: 0, trees: 0, verified: 0, friends: 0 });
  assert.equal(none.length, 10);
  assert.ok(none.every((b) => !b.earned));
  const some = badges({ best: 31, trees: 2, verified: 1, friends: 3 });
  const earned = some.filter((b) => b.earned).map((b) => b.id);
  assert.deepEqual(earned, ['firstDay', 'week', 'month', 'firstTree', 'verifiedTree', 'circle']);
  const keeper = badges({ best: 0, trees: 6, verified: 5, friends: 0 }).filter((b) => b.earned).map((b) => b.id);
  assert.deepEqual(keeper, ['firstTree', 'verifiedTree', 'keeper', 'grove']);
});

test('countries: codes, typed names and old free-text values all resolve', () => {
  assert.ok(COUNTRIES.length >= 190);
  assert.equal(new Set(COUNTRIES.map((c) => c.code)).size, COUNTRIES.length, 'no duplicate codes');
  assert.ok(COUNTRIES.every((c) => /^[A-Z]{2}$/.test(c.code) && c.name.length > 2));
  for (const [input, code] of [['KE', 'KE'], ['ke', 'KE'], [' Kenya ', 'KE'], ['kenya', 'KE'], ['USA', 'US'], ['United States', 'US'], ['UK', 'GB'], ['Ivory Coast', 'CI'], ['Côte d’Ivoire', 'CI'], ['Cote d\'Ivoire', 'CI'], ['Turkey', 'TR'], ['DRC', 'CD'], ['Tanzania', 'TZ']] as const) {
    assert.equal(countryCode(input), code, input);
  }
  assert.equal(countryCode('Atlantis'), null);
  assert.equal(countryCode(''), null);
  assert.equal(countryCode(null), null);
  assert.equal(countryName('ke'), 'Kenya');
  assert.equal(countryName('Atlantis'), 'Atlantis', 'unknown values are shown as typed');
  assert.equal(countryFlag('KE'), '🇰🇪');
  assert.equal(countryFlag('Atlantis'), '');
});

test('format: small amounts never read as zero', () => {
  assert.equal(ecoin(0), '0.00');
  assert.equal(ecoin(null), '0.00');
  assert.equal(ecoin(101.416), '101.42');
  assert.equal(ecoin(0.00042), '0.00042');
  assert.equal(ecoin(0.0000001), '0.00');
  assert.equal(hms(3661), '01:01:01');
  assert.equal(hms(-5), '00:00:00');
  assert.equal(hms(43200), '12:00:00');
  assert.equal(rate(0.000055), '0.000055');
  assert.equal(rate(0.0833), '0.0833');
  assert.equal(rate(0), '0.0000');
});

test('seedling: a seed at 0, grows with every stage, stays inside its box', () => {
  const count = (s: number) => seedlingShapes(s).length;
  assert.ok(!seedlingShapes(0).some((s) => s.k === 'path'), 'a seed has no stem or leaves');
  assert.ok(seedlingShapes(0.5).some((s) => s.k === 'path' && s.stroke), 'a running session has a stem');
  let last = count(0.5);
  for (let stage = 1; stage <= 12; stage++) {
    assert.ok(count(stage) >= last, `stage ${stage} never has fewer parts than the one before`);
    last = count(stage);
  }
  assert.deepEqual(seedlingShapes(40), seedlingShapes(12), 'clamped above 12');
  assert.deepEqual(seedlingShapes(-3), seedlingShapes(0), 'clamped below 0');
  for (const stage of [0, 3, 6, 9, 12]) {
    for (const s of seedlingShapes(stage)) {
      const nums = s.k === 'path' ? (s.d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number) : [s.cx, s.cy];
      assert.ok(nums.every((n) => n >= 0 && n <= SEEDLING_BOX), `stage ${stage} draws inside the box`);
    }
  }
  const svg = seedlingSvg(12, 120);
  assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && svg.includes('width="120"'));
});

test('ledger: rows are named from what the backend writes', () => {
  const kind = (type: string, meta: { reason?: string; source?: string } | null) => ledgerKind({ meta });
  assert.equal(kind('earn', { reason: 'end_session' }), 'daily');
  assert.equal(kind('earn', { reason: 'heartbeat' }), 'daily');
  assert.equal(kind('earn', { reason: 'tree_planting_deposit' }), 'tree');
  assert.equal(kind('earn', { reason: 'tree_planting_verified' }), 'followup');
  assert.equal(kind('earn', { source: 'referral' }), 'referral');
  assert.equal(kind('earn', { reason: 'step_counter_5000' }), 'reward');
  assert.equal(kind('earn', { source: 'green_journey' }), 'reward');
  assert.equal(kind('spend', { reason: 'streak_recovery' }), 'streak');
  assert.equal(kind('earn', { reason: 'something_new' }), 'other');
  assert.equal(kind('earn', null), 'other');
  assert.equal(ledgerKey({ meta: { reason: 'end_session' } }), 'ledger.daily');
  assert.equal(ledgerKey({ meta: null }), 'ledger.other');
});

test('ledger: a spend is money out, and never counts as earned', () => {
  assert.equal(ledgerAmount({ amount: 0.0007, type: 'earn' }), 0.0007);
  assert.equal(ledgerAmount({ amount: 2, type: 'spend' }), -2);
  assert.equal(ledgerAmount({ amount: -2, type: 'spend' }), -2);
  assert.equal(ledgerAmount({ amount: -5, type: 'earn' }), -5);
  assert.equal(ledgerAmount({ amount: Number('x'), type: 'earn' }), 0);
  const rows = [{ amount: 0.5, type: 'earn' }, { amount: 2, type: 'spend' }, { amount: 100, type: 'earn' }, { amount: -1, type: 'earn' }];
  assert.equal(earnedTotal(rows), 100.5);
  assert.equal(earnedTotal([]), 0);
});

const DAY = 86_400_000;
const NOW = Date.parse('2027-01-10T09:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();
const tree = (over: Record<string, unknown> = {}) => ({
  id: 't',
  status: 'pending',
  ecoin_awarded: 100,
  planted_at: iso(NOW - 10 * DAY),
  created_at: iso(NOW - 10 * DAY),
  followup_due_at: iso(NOW + 20 * DAY),
  followup_submitted_at: null as string | null,
  rejection_reason: null as string | null,
  ...over,
});

test('trees: the states the backend has, and only those', () => {
  assert.equal(treeState(tree(), NOW), 'planted');
  assert.equal(treeState(tree({ followup_due_at: iso(NOW - 1) }), NOW), 'due', 'the follow-up opens when 30 days have passed');
  assert.equal(treeState(tree({ followup_due_at: iso(NOW + 2 * DAY) }), NOW), 'planted', 'not early');
  assert.equal(treeState(tree({ status: 'verified', followup_submitted_at: iso(NOW) }), NOW), 'verified');
  assert.equal(treeState(tree({ status: 'rejected' }), NOW), 'rejected');
});

test('trees: the follow-up marker row is never a tree', () => {
  const marker = tree({ id: 'm', status: 'verified', ecoin_awarded: 0, followup_due_at: iso(NOW), rejection_reason: 'followup_marker:abc' });
  const rejected = tree({ id: 'r', status: 'rejected', rejection_reason: 'Photo does not show a tree' });
  const verified = tree({ id: 'v', status: 'verified', followup_submitted_at: iso(NOW - DAY) });
  const due = tree({ id: 'd', followup_due_at: iso(NOW - DAY) });
  const rows = [tree({ id: 'p' }), marker, rejected, verified, due];
  assert.equal(isMarker(marker), true);
  assert.equal(isMarker(rejected), false);
  assert.deepEqual(realTrees(rows).map((r) => r.id), ['p', 'r', 'v', 'd']);
  assert.deepEqual(treeCounts(rows, NOW), { planted: 3, verified: 1, due: 1 });
});

test('trees: drawn growing through the 30-day wait', () => {
  const at = (days: number) => treeStage(tree({ planted_at: iso(NOW - days * DAY), created_at: iso(NOW - days * DAY), followup_due_at: iso(NOW + (30 - days) * DAY) }), NOW);
  assert.equal(at(0), 2);
  assert.equal(at(15), 5);
  assert.equal(at(29.9), 8);
  assert.ok(at(5) < at(10) && at(10) < at(20));
  assert.equal(treeStage(tree({ followup_due_at: iso(NOW - DAY) }), NOW), 8, 'waits at 8 until its photo');
  assert.equal(treeStage(tree({ status: 'verified' }), NOW), 12);
  assert.equal(treeStage(tree({ status: 'rejected' }), NOW), 0);
  assert.equal(treeStage(tree({ followup_due_at: null }), NOW), 2);
});

test('trees: this week counts a new tree or an accepted follow-up, not a marker or a rejection', () => {
  const week = NOW - 3 * DAY;
  assert.equal(actedSince([tree({ created_at: iso(NOW - DAY) })], week), true);
  assert.equal(actedSince([tree({ created_at: iso(NOW - 40 * DAY), status: 'verified', followup_submitted_at: iso(NOW - DAY) })], week), true);
  assert.equal(actedSince([tree({ created_at: iso(NOW - 40 * DAY) })], week), false);
  assert.equal(actedSince([tree({ created_at: iso(NOW - DAY), status: 'rejected' })], week), false);
  assert.equal(actedSince([tree({ created_at: iso(NOW - DAY), status: 'verified', rejection_reason: 'followup_marker:x' })], week), false);
});

test('errors: the screen gets a translated message, never the server text', () => {
  assert.equal(errorKey({ name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function' }), 'auth.network');
  assert.equal(errorKey(new TypeError('Network request failed')), 'auth.network');
  assert.equal(errorKey({ message: 'Mining configuration unavailable. Please try again.' }), 'auth.genericError');
  assert.equal(errorKey(null), 'auth.genericError');
  assert.equal(proofErrorKey({ message: 'Too far from original location (312m)' }), 'prove.tooFar');
  assert.equal(proofErrorKey({ message: 'Duplicate follow-up photo' }), 'prove.duplicate');
  assert.equal(proofErrorKey(new Error('Duplicate photo detected')), 'prove.duplicate');
  assert.equal(proofErrorKey({ message: 'Planting already verified' }), 'prove.alreadyDone');
  assert.equal(proofErrorKey({ message: 'Follow-up already submitted' }), 'prove.alreadyDone');
  assert.equal(proofErrorKey({ message: 'Invalid GPS coordinates' }), 'prove.submitFail');
  assert.equal(proofErrorKey('Failed to fetch'), 'auth.network');
});
