import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { planReminders } from '@/lib/reminders';
import { functionErrorMessage, supabase } from '@/lib/supabase';
import { timezone } from '@/lib/format';
import { useUserId } from './useAuth';

export type EarnSession = {
  id: string;
  started_at: string;
  ends_at: string;
  status: string;
  mining_session_number: 1 | 2;
  earned_points: number | null;
  boost_multiplier: number | null;
};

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

/**
 * Counts today for the streak. Any real activity keeps it: a Daily earn
 * session, a proved action or follow-up (and, on the server, a friend joining
 * through your invite). Freezes earned at milestones and from invites cover
 * missed days automatically.
 */
export async function checkInToday(source: 'earn' | 'action' | 'followup') {
  const { error } = await supabase.rpc('streak_checkin_activity', { p_timezone: timezone(), p_source: source });
  if (error) await supabase.rpc('streak_checkin_simple', { p_timezone: timezone() });
}

type StreakStatus = {
  streak_freezes_available?: number;
  current_streak_days?: number;
  last_mined_day_key?: string | null;
  today_day_key?: string;
  is_broken?: boolean;
};

/**
 * The streak the user actually has today. The server keeps the last stored
 * count until the next check-in, so a user who skipped days would otherwise
 * still see their old number. A streak only counts if the user earned today
 * or yesterday and it is not waiting to be recovered.
 */
export function liveStreak(s: StreakStatus | null): number {
  if (!s || s.is_broken || !s.last_mined_day_key || !s.today_day_key) return 0;
  const today = Date.parse(`${s.today_day_key}T00:00:00Z`);
  const last = Date.parse(`${s.last_mined_day_key}T00:00:00Z`);
  const gapDays = Math.round((today - last) / 86_400_000);
  return gapDays === 0 || gapDays === 1 ? Math.max(0, Number(s.current_streak_days) || 0) : 0;
}

/**
 * Daily earn. Sessions are started, resumed and closed by the existing
 * start_session and end_session Edge Functions, which compute and record
 * every point on the server. The phone only shows the running total.
 * Starting a session never requires watching an ad.
 */
export function useEarnSession() {
  const userId = useUserId();
  const { t } = useI18n();
  const [session, setSession] = useState<EarnSession | null>(null);
  const [ratePerHour, setRatePerHour] = useState(0);
  const [token, setToken] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [freezes, setFreezes] = useState(0);
  const [activeToday, setActiveToday] = useState(false);
  const userRef = useRef(userId);
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    // Never carry one user's session into another user's account.
    setForUser(userId);
    setSession(null);
    setToken(null);
    setRatePerHour(0);
    setStreak(0);
    setFreezes(0);
    setActiveToday(false);
    setError(null);
  }

  const persist = useCallback(async (uid: string, t: string | null, rate: number) => {
    if (t) await AsyncStorage.setItem(tokenKey(uid), JSON.stringify({ t, rate }));
    else await AsyncStorage.removeItem(tokenKey(uid));
  }, []);

  const callStart = useCallback(
    async (uid: string, sessionNumber: 1 | 2) => {
      const { data, error: err } = await supabase.functions.invoke('start_session', {
        body: { device_key: await deviceKey(uid), fingerprint: `${Platform.OS}-app`, session_number: sessionNumber },
      });
      if (err) throw err;
      if (userRef.current !== uid || !data?.session) return;
      const rate = Number(data.effective_rate_per_hour) || 0;
      setSession(data.session as EarnSession);
      setToken(data.session_token);
      setRatePerHour(rate);
      await persist(uid, data.session_token, rate);
      return data.session as EarnSession;
    },
    [persist],
  );

  const load = useCallback(async () => {
    userRef.current = userId;
    if (!userId) return;
    const uid = userId;
    const { data } = await supabase
      .from('mining_sessions')
      .select('id, started_at, ends_at, status, mining_session_number, earned_points, boost_multiplier')
      .eq('user_id', uid)
      .eq('status', 'active')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (userRef.current !== uid) return;
    const active = data as EarnSession | null;
    if (!active) {
      setSession(null);
      setToken(null);
      await persist(uid, null, 0);
    } else {
      const saved = await AsyncStorage.getItem(tokenKey(uid));
      if (saved) {
        const { t, rate } = JSON.parse(saved);
        setSession(active);
        setToken(t);
        setRatePerHour(Number(rate) || 0);
      } else if (new Date(active.ends_at).getTime() > Date.now()) {
        // Still running, started on another device or the old app: resume it
        // (start_session resumes an active session and issues a fresh token).
        await callStart(uid, active.mining_session_number);
      } else {
        // Finished but this phone has no token (reinstall, old app): never
        // start a new session here, which would close this one unpaid.
        // end_session accepts the session id from its owner, so Collect works.
        setSession(active);
        setToken(active.id);
        setRatePerHour(0);
      }
    }
    const { data: s } = await supabase.rpc('streak_status_simple', { p_timezone: timezone() });
    if (userRef.current === uid) {
      const st = s as StreakStatus | null;
      setStreak(liveStreak(st));
      setFreezes(Math.max(0, Number(st?.streak_freezes_available) || 0));
      const today = !!st?.last_mined_day_key && st.last_mined_day_key === st.today_day_key;
      setActiveToday(today);
      // Reminders on this phone: session end, come back, and streak at risk.
      const running = active && new Date(active.ends_at).getTime() > Date.now() ? active.ends_at : null;
      planReminders(t, running, { days: liveStreak(st), activeToday: today }).catch(() => undefined);
    }
  }, [userId, persist, callStart, t]);

  // Loads on open, on return to the screen, and when the signed-in user changes.
  useFocusEffect(
    useCallback(() => {
      load().catch(() => undefined);
    }, [load]),
  );

  // Tick once a second, unless the user has asked for reduced motion.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      timer = setInterval(() => setNow(Date.now()), reduce ? 60_000 : 1000);
    });
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, []);

  const start = useCallback(async () => {
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const { data: status } = await supabase
        .from('user_mining_status')
        .select('mining_session_number, mining_day_anchor_date')
        .eq('user_id', userId)
        .maybeSingle();
      const today = new Date().toISOString().slice(0, 10);
      const next: 1 | 2 =
        status?.mining_day_anchor_date === today && status?.mining_session_number === 1 ? 2 : 1;
      await callStart(userId, next);
      await checkInToday('earn');
      // load() also plans the session-end and come-back reminders on this phone.
      await load();
    } catch (e) {
      setError(await functionErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }, [userId, callStart, load]);

  const claim = useCallback(async () => {
    if (!userId || !token) return;
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await supabase.functions.invoke('end_session', { body: { session_token: token } });
      if (err) throw err;
      await persist(userId, null, 0);
      await load();
    } catch (e) {
      setError(await functionErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }, [userId, token, persist, load]);

  /** One tap when a session has ended: collect it, then start the next one. */
  const collectAndStart = useCallback(async () => {
    if (!userId || !token) return;
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await supabase.functions.invoke('end_session', { body: { session_token: token } });
      if (err) throw err;
      await persist(userId, null, 0);
    } catch (e) {
      setError(await functionErrorMessage(e));
      setBusy(false);
      return false;
    }
    setBusy(false);
    await start();
    return true;
  }, [userId, token, persist, start]);

  const startedMs = session ? new Date(session.started_at).getTime() : 0;
  const endsMs = session ? new Date(session.ends_at).getTime() : 0;
  const lengthSec = session ? Math.max(1, (endsMs - startedMs) / 1000) : 12 * 3600;
  const elapsedSec = session ? Math.min(lengthSec, Math.max(0, (now - startedMs) / 1000)) : 0;
  const leftSec = session ? Math.max(0, (endsMs - now) / 1000) : 0;
  const earnedSoFar = session ? (ratePerHour * elapsedSec) / 3600 : 0;
  const finished = !!session && leftSec <= 0;

  return {
    session,
    running: !!session && !finished,
    finished,
    sessionNumber: session?.mining_session_number ?? null,
    ratePerHour,
    ratePerDay: ratePerHour * 24,
    earnedSoFar,
    leftSec,
    progress: session ? leftSec / lengthSec : 0,
    streak,
    freezes,
    activeToday,
    busy,
    error,
    start,
    claim,
    collectAndStart,
    reload: load,
  };
}
