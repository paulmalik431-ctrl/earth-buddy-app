import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getUserCache, setUserCache } from '@/lib/cache';
import { useAuthSession } from '@/hooks/useAuthSession';

export interface StreakStatus {
  today_day_key: string;
  current_streak_days: number;
  best_streak: number;
  last_mined_day_key: string | null;
  is_broken: boolean;
  can_recover: boolean;
  recovery_seconds_left: number;
  streak_freezes_available: number;
  at_risk: boolean;
  milestone_reached?: number;
  error?: string;
}

export interface UseStreakReturn {
  streak: number;
  bestStreak: number;
  isBroken: boolean;
  canRecover: boolean;
  recoverySecondsLeft: number;
  freezesAvailable: number;
  atRisk: boolean;
  isLoading: boolean;
  lastMinedDay: string | null;
  fetchStreak: () => Promise<StreakStatus | null>;
  checkin: () => Promise<StreakStatus | null>;
  recoverByAd: () => Promise<StreakStatus | null>;
  recoverByEcoin: () => Promise<StreakStatus | null>;
  useFreeze: () => Promise<StreakStatus | null>;
}

const TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';
const CACHE_KEY = 'streak';

const EMPTY_STATUS: StreakStatus = {
  today_day_key: '',
  current_streak_days: 0,
  best_streak: 0,
  last_mined_day_key: null,
  is_broken: false,
  can_recover: false,
  recovery_seconds_left: 0,
  streak_freezes_available: 0,
  at_risk: false,
};

export function useStreakSimple(): UseStreakReturn {
  const { userId } = useAuthSession();
  const cached = getUserCache<number>(userId, CACHE_KEY);
  const [status, setStatus] = useState<StreakStatus>({
    ...EMPTY_STATUS,
    current_streak_days: cached || 0,
  });
  const [isLoading, setIsLoading] = useState(!cached);
  const fetchingRef = useRef(false);
  const mountedRef = useRef(true);
  const userIdRef = useRef<string | null>(userId);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // Reset displayed streak whenever the authenticated user changes —
  // never show the previous user's streak even for one frame.
  useEffect(() => {
    userIdRef.current = userId;
    if (!userId) {
      setStatus(EMPTY_STATUS);
      setIsLoading(false);
      return;
    }
    const c = getUserCache<number>(userId, CACHE_KEY);
    setStatus({ ...EMPTY_STATUS, current_streak_days: c || 0 });
    setIsLoading(!c);
  }, [userId]);

  const applyResult = useCallback((data: StreakStatus) => {
    if (!mountedRef.current) return;
    setStatus(data);
    setIsLoading(false);
    setUserCache(userIdRef.current, CACHE_KEY, data.current_streak_days, { ttl: 300000 });
  }, []);

  const callRpc = useCallback(async (
    fn: string,
    maxRetries = 3
  ): Promise<StreakStatus | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Nairobi';

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const { data, error } = await supabase.rpc(fn as any, { p_timezone: tz });
      if (!error) {
        const result = data as unknown as StreakStatus;
        if (!result?.error) return result;
      }
      console.warn(`[Streak] ${fn} attempt ${attempt} failed:`, error);
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 500 * Math.pow(2, attempt - 1)));
      }
    }
    return null;
  }, []);

  const fetchStreak = useCallback(async () => {
    if (fetchingRef.current) return null;
    fetchingRef.current = true;
    setIsLoading(true);
    try {
      const r = await callRpc('streak_status_simple');
      if (r) applyResult(r);
      return r;
    } finally { fetchingRef.current = false; }
  }, [callRpc, applyResult]);

  const checkin = useCallback(async () => {
    const r = await callRpc('streak_checkin_simple');
    if (r) applyResult(r);
    return r;
  }, [callRpc, applyResult]);

  const recoverByAd = useCallback(async () => {
    const r = await callRpc('streak_recover_by_ad');
    if (r) applyResult(r);
    return r;
  }, [callRpc, applyResult]);

  const recoverByEcoin = useCallback(async () => {
    const r = await callRpc('streak_recover_by_ecoin');
    if (r) applyResult(r);
    return r;
  }, [callRpc, applyResult]);

  const useFreeze = useCallback(async () => {
    const r = await callRpc('streak_use_freeze');
    if (r) applyResult(r);
    return r;
  }, [callRpc, applyResult]);

  useEffect(() => {
    const t = setTimeout(fetchStreak, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const h = () => fetchStreak();
    window.addEventListener('focus', h);
    return () => window.removeEventListener('focus', h);
  }, [fetchStreak]);

  return {
    streak: status.current_streak_days,
    bestStreak: status.best_streak,
    isBroken: status.is_broken,
    canRecover: status.can_recover,
    recoverySecondsLeft: status.recovery_seconds_left,
    freezesAvailable: status.streak_freezes_available,
    atRisk: status.at_risk,
    isLoading,
    lastMinedDay: status.last_mined_day_key,
    fetchStreak,
    checkin,
    recoverByAd,
    recoverByEcoin,
    useFreeze,
  };
}
