import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import { useUserId } from '@/hooks/useAuth';
import { timezone } from '@/lib/format';
import { useI18n, type Key } from '@/lib/i18n';
import { planFirstWeek, planReminders } from '@/lib/reminders';
import { errorKey } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { liveStreak, SESSION_HOURS, type StreakStatus } from './streak';

/**
 * Daily earn, held in one place for the whole app.
 *
 * Every screen reads the same session, streak and freezes, so Home and the
 * Daily earn screen can never disagree, the backend is asked once (not once
 * per screen), and only the small pieces that show a running clock redraw
 * each second. Sessions are started and closed by the start_session and
 * end_session Edge Functions, which compute and record every point on the
 * server. The phone only shows the running total.
 */

export type EarnSession = {
  id: string;
  started_at: string;
  ends_at: string;
  status: string;
  mining_session_number: 1 | 2;
  earned_points: number | null;
  boost_multiplier: number | null;
};

export type Phase = 'idle' | 'running' | 'ready';

type State = {
  uid: string | null;
  loaded: boolean;
  session: EarnSession | null;
  token: string | null;
  ratePerHour: number;
  phase: Phase;
  streak: number;
  best: number;
  freezes: number;
  activeToday: boolean;
  todayKey: string | null;
  /** Day keys (YYYY-MM-DD) with activity, most recent two weeks. */
  activeDays: string[];
  /** Whether the backend can hand out a freeze for a watched ad, and if one is left today. */
  adFreeze: 'unknown' | 'ready' | 'used' | 'full' | 'off';
  busy: boolean;
  /** What to tell the user after a failed start or collect, as a translation key. */
  error: Key | null;
};

const blank = (uid: string | null): State => ({
  uid,
  loaded: false,
  session: null,
  token: null,
  ratePerHour: 0,
  phase: 'idle',
  streak: 0,
  best: 0,
  freezes: 0,
  activeToday: false,
  todayKey: null,
  activeDays: [],
  adFreeze: 'unknown',
  busy: false,
  error: null,
});

let state: State = blank(null);
const listeners = new Set<() => void>();
const get = () => state;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

type T = (key: Key, vars?: Record<string, string | number>) => string;

// v2: rates saved before the 24 Dec backend fix were wrong, so they are ignored.
const tokenKey = (uid: string) => `eco.earn.v2.${uid}`;
const deviceKeyFor = (uid: string) => `eco.device.${uid}`;

async function deviceKey(uid: string) {
  const existing = await AsyncStorage.getItem(deviceKeyFor(uid));
  if (existing) return existing;
  const created = Crypto.randomUUID();
  await AsyncStorage.setItem(deviceKeyFor(uid), created);
  return created;
}

async function persist(uid: string, token: string | null, rate: number) {
  if (token) await AsyncStorage.setItem(tokenKey(uid), JSON.stringify({ t: token, rate }));
  else await AsyncStorage.removeItem(tokenKey(uid));
}

// Flips a running session to "ready" at the moment it ends.
let phaseTimer: ReturnType<typeof setTimeout> | null = null;
function syncPhase() {
  if (phaseTimer) clearTimeout(phaseTimer);
  phaseTimer = null;
  const s = state.session;
  const phase: Phase = !s ? 'idle' : new Date(s.ends_at).getTime() <= Date.now() ? 'ready' : 'running';
  if (phase !== state.phase) set({ phase });
  if (s && phase === 'running') {
    // Long timers are checked again when the app returns to the foreground.
    const wait = Math.min(new Date(s.ends_at).getTime() - Date.now() + 300, 2 ** 31 - 1);
    phaseTimer = setTimeout(syncPhase, wait);
  }
}
AppState.addEventListener('change', (s) => {
  if (s === 'active') syncPhase();
});

/**
 * Counts today for the streak. Any real activity keeps it: a Daily earn
 * session, a proved action or follow-up (and, on the server, a friend joining
 * through your invite). Freezes cover missed days automatically.
 */
export async function checkInToday(source: 'earn' | 'action' | 'followup') {
  const { error } = await supabase.rpc('streak_checkin_activity', { p_timezone: timezone(), p_source: source });
  if (error) await supabase.rpc('streak_checkin_simple', { p_timezone: timezone() });
}

async function callStart(uid: string, sessionNumber: 1 | 2) {
  const { data, error } = await supabase.functions.invoke('start_session', {
    body: { device_key: await deviceKey(uid), fingerprint: `${Platform.OS}-app`, session_number: sessionNumber },
  });
  if (error) throw error;
  if (state.uid !== uid || !data?.session) return;
  const rate = Number(data.effective_rate_per_hour) || 0;
  set({ session: data.session as EarnSession, token: data.session_token, ratePerHour: rate });
  syncPhase();
  await persist(uid, data.session_token, rate);
}

let loading: Promise<void> | null = null;
let loadedAt = 0;

/**
 * Reads the session, streak and freezes for this user. Safe to call often:
 * calls made while one is in flight share it, and `maxAgeMs` skips the
 * round trip when the last answer is that fresh (moving between tabs).
 */
export function loadEarn(uid: string | null, t: T, maxAgeMs = 0): Promise<void> {
  if (state.uid !== uid) {
    // Never carry one user's session into another user's account.
    state = blank(uid);
    listeners.forEach((l) => l());
    loading = null;
    loadedAt = 0;
  }
  if (!uid) return Promise.resolve();
  if (loading) return loading;
  if (maxAgeMs > 0 && state.loaded && Date.now() - loadedAt < maxAgeMs) {
    syncPhase();
    return Promise.resolve();
  }
  const run: Promise<void> = (async () => {
    const { data } = await supabase
      .from('mining_sessions')
      .select('id, started_at, ends_at, status, mining_session_number, earned_points, boost_multiplier')
      .eq('user_id', uid)
      .eq('status', 'active')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (state.uid !== uid) return;
    const active = data as EarnSession | null;
    if (!active) {
      set({ session: null, token: null, ratePerHour: 0 });
      await persist(uid, null, 0);
    } else {
      const saved = await AsyncStorage.getItem(tokenKey(uid));
      if (saved) {
        const { t: token, rate } = JSON.parse(saved);
        set({ session: active, token, ratePerHour: Number(rate) || 0 });
      } else if (new Date(active.ends_at).getTime() > Date.now()) {
        // Still running, started on another device or the old app: resume it
        // (start_session resumes an active session and issues a fresh token).
        await callStart(uid, active.mining_session_number);
      } else {
        // Finished but this phone has no token (reinstall, old app): never
        // start a new session here, which would close this one unpaid.
        // end_session accepts the session id from its owner, so Collect works.
        set({ session: active, token: active.id, ratePerHour: 0 });
      }
    }
    syncPhase();

    const since = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
    const [status, days, ad] = await Promise.all([
      supabase.rpc('streak_status_simple', { p_timezone: timezone() }),
      supabase.from('mining_checkins').select('day_key').eq('user_id', uid).gte('day_key', since),
      supabase.rpc('ad_freeze_status', { p_timezone: timezone() }),
    ]);
    if (state.uid !== uid) return;
    const st = (status.data as StreakStatus | null) ?? null;
    const streak = liveStreak(st);
    const todayKey = st?.today_day_key ?? null;
    const activeToday = !!st?.last_mined_day_key && st.last_mined_day_key === todayKey;
    const adState = ad.error ? 'off' : ((ad.data as { state?: State['adFreeze'] } | null)?.state ?? 'off');
    set({
      loaded: true,
      streak,
      best: Math.max(streak, Number(st?.best_streak) || 0),
      freezes: Math.max(0, Number(st?.streak_freezes_available) || 0),
      activeToday,
      todayKey,
      activeDays: ((days.data as { day_key: string }[] | null) ?? []).map((d) => d.day_key),
      adFreeze: adState,
    });
    // Reminders on this phone: session end, come back, and streak at risk.
    const running = state.session && state.phase === 'running' ? state.session.ends_at : null;
    planReminders(t, running, { days: streak, activeToday }).catch(() => undefined);
    supabase.auth
      .getSession()
      .then(({ data: auth }) => planFirstWeek(t, uid, auth.session?.user.created_at))
      .catch(() => undefined);
    loadedAt = Date.now();
  })()
    .catch(() => {
      if (state.uid === uid) set({ loaded: true });
    })
    .finally(() => {
      // A newer load (another account) may have replaced this one meanwhile.
      if (loading === run) loading = null;
    });
  loading = run;
  return run;
}

async function startSession(uid: string, t: T) {
  set({ busy: true, error: null });
  try {
    const { data: status } = await supabase
      .from('user_mining_status')
      .select('mining_session_number, mining_day_anchor_date')
      .eq('user_id', uid)
      .maybeSingle();
    const today = new Date().toISOString().slice(0, 10);
    const next: 1 | 2 = status?.mining_day_anchor_date === today && status?.mining_session_number === 1 ? 2 : 1;
    await callStart(uid, next);
    await checkInToday('earn');
    await loadEarn(uid, t);
  } catch (e) {
    console.log(`[earn] start failed: ${String((e as Error)?.message ?? e)}`);
    set({ error: errorKey(e) });
  } finally {
    set({ busy: false });
  }
}

/** One tap when a session has ended: collect it, then start the next one. */
async function collectAndStart(uid: string, t: T) {
  if (!state.token) return false;
  set({ busy: true, error: null });
  try {
    const { error } = await supabase.functions.invoke('end_session', { body: { session_token: state.token } });
    if (error) throw error;
    await persist(uid, null, 0);
    set({ session: null, token: null, ratePerHour: 0 });
    syncPhase();
  } catch (e) {
    console.log(`[earn] collect failed: ${String((e as Error)?.message ?? e)}`);
    set({ error: errorKey(e), busy: false });
    return false;
  }
  await startSession(uid, t);
  return true;
}

/** After a watched ad: one streak freeze, at most one a day. Returns an error key, or nothing. */
export async function claimAdFreeze(): Promise<string | void> {
  const { data, error } = await supabase.rpc('grant_ad_streak_freeze', { p_timezone: timezone() });
  if (error) return 'reward.failed';
  const r = data as { freezes?: number; state?: State['adFreeze'] } | null;
  set({ freezes: Math.max(0, Number(r?.freezes) || state.freezes), adFreeze: r?.state ?? 'used' });
}

/** Session, streak and actions. Redraws only when one of them changes, not every second. */
export function useEarn() {
  const uid = useUserId();
  const { t } = useI18n();
  const s = useSyncExternalStore(subscribe, get, get);
  const mine = s.uid === uid ? s : blank(uid);

  const start = useCallback(() => (uid ? startSession(uid, t) : Promise.resolve()), [uid, t]);
  const collect = useCallback(() => (uid ? collectAndStart(uid, t) : Promise.resolve(false)), [uid, t]);

  return {
    ...mine,
    sessionNumber: mine.session?.mining_session_number ?? null,
    start,
    collectAndStart: collect,
  };
}

/**
 * Asks the server for the latest session and streak whenever the screen
 * comes into view. Call it once in each screen that shows Daily earn; the
 * components inside just read the result with useEarn().
 */
export function useEarnRefresh() {
  const uid = useUserId();
  const { t } = useI18n();
  useFocusEffect(
    useCallback(() => {
      loadEarn(uid, t, 10_000).catch(() => undefined);
    }, [uid, t]),
  );
}

/**
 * The moving part of a session: time left, share done and the running total.
 * Use it only in the small components that show a clock, so nothing else
 * redraws each second. Slows to once a minute when the user has asked for
 * reduced motion.
 */
export function useEarnClock() {
  const s = useSyncExternalStore(subscribe, get, get);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (s.phase !== 'running') return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        setNow(Date.now());
        timer = setInterval(() => setNow(Date.now()), reduce ? 60_000 : 1000);
      });
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [s.phase, s.session?.id]);

  const session = s.session;
  if (!session) return { leftSec: 0, done: 0, earned: 0, lengthSec: SESSION_HOURS * 3600 };
  const startMs = new Date(session.started_at).getTime();
  const endMs = new Date(session.ends_at).getTime();
  const lengthSec = Math.max(1, (endMs - startMs) / 1000);
  // Once the session has ended the clock stops ticking, so read it as complete.
  const at = s.phase === 'ready' ? endMs : now;
  const elapsed = Math.min(lengthSec, Math.max(0, (at - startMs) / 1000));
  return {
    leftSec: Math.max(0, lengthSec - elapsed),
    done: elapsed / lengthSec,
    earned: (s.ratePerHour * elapsed) / 3600,
    lengthSec,
  };
}
