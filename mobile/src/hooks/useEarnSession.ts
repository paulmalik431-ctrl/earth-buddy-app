import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { scheduleSessionEndReminder, scheduleStreakReminder } from '@/lib/reminders';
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
 * Daily earn. Sessions are started, resumed and closed by the existing
 * start_session and end_session Edge Functions, which compute and record
 * every point on the server. The phone only shows the running total.
 * Starting a session never requires watching an ad.
 */
export function useEarnSession() {
  const userId = useUserId();
  const [session, setSession] = useState<EarnSession | null>(null);
  const [ratePerHour, setRatePerHour] = useState(0);
  const [token, setToken] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const userRef = useRef(userId);
  const [forUser, setForUser] = useState(userId);
  if (forUser !== userId) {
    // Never carry one user's session into another user's account.
    setForUser(userId);
    setSession(null);
    setToken(null);
    setRatePerHour(0);
    setStreak(0);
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
    const days = Number((s as { current_streak_days?: number } | null)?.current_streak_days ?? 0);
    if (userRef.current === uid) setStreak(days);
  }, [userId, persist, callStart]);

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
      const started = await callStart(userId, next);
      const { data: streakData } = await supabase.rpc('streak_checkin_simple', { p_timezone: timezone() });
      await load();
      // Retention: a push when this session ends, and a streak nudge for tomorrow.
      if (started?.ends_at) await scheduleSessionEndReminder(userId, started.ends_at);
      const s = streakData as { current_streak_days?: number; current_streak?: number } | null;
      await scheduleStreakReminder(userId, Number(s?.current_streak_days ?? s?.current_streak ?? 0));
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
    busy,
    error,
    start,
    claim,
    reload: load,
  };
}
