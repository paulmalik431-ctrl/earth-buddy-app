import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getCache, setCache } from '@/lib/cache';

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
  already_mined_today?: boolean;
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

const TIMEZONE = 'Africa/Nairobi';
const CACHE_KEY = 'streak_v2';

export function useStreakSimple(): UseStreakReturn {
  const cached = getCache<number>(CACHE_KEY);
  const [status, setStatus] = useState<StreakStatus>({
    today_day_key: '',
    current_streak_days: cached || 0,
    best_streak: 0,
    last_mined_day_key: null,
    is_broken: false,
    can_recover: false,
    recovery_seconds_left: 0,
    streak_freezes_available: 0,
    at_risk: false,
  });
  const [isLoading, setIsLoading] = useState(!cached);
  const fetchingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const applyResult = useCallback((data: StreakStatus) => {
    if (!mountedRef.current) return;
    setStatus(data);
    setIsLoading(false);
    setCache(CACHE_KEY, data.current_streak_days, { ttl: 300000 });
  }, []);

  const callRpc = useCallback(async (
    fn: string, args?: Record<string, unknown>
  ): Promise<StreakStatus | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const { data, error } = await supabase.rpc(
      fn as any, { p_timezone: TIMEZONE, ...args }
    );

    if (error) {
      console.error(`[Streak] ${fn} error:`, error);
      return null;
    }
    const result = data as unknown as StreakStatus;
    if (result?.error) {
      console.error(`[Streak] ${fn} result error:`, result.error);
      return null;
    }
    return result;
  }, []);

  const fetchStreak = useCallback(async (): Promise<StreakStatus | null> => {
    if (fetchingRef.current) return null;
    fetchingRef.current = true;
    setIsLoading(true);
    try {
      const result = await callRpc('streak_status_simple');
      if (result) applyResult(result);
      return result;
    } finally {
      fetchingRef.current = false;
    }
  }, [callRpc, applyResult]);

  const checkin = useCallback(async (): Promise<StreakStatus | null> => {
    const result = await callRpc('streak_checkin_simple');
    if (result) applyResult(result);
    return result;
  }, [callRpc, applyResult]);

  const recoverByAd = useCallback(async (): Promise<StreakStatus | null> => {
    const result = await callRpc('streak_recover_by_ad');
    if (result) applyResult(result);
    return result;
  }, [callRpc, applyResult]);

  const recoverByEcoin = useCallback(async (): Promise<StreakStatus | null> => {
    const result = await callRpc('streak_recover_by_ecoin');
    if (result) applyResult(result);
    return result;
  }, [callRpc, applyResult]);

  const useFreeze = useCallback(async (): Promise<StreakStatus | null> => {
    const result = await callRpc('streak_use_freeze');
    if (result) applyResult(result);
    return result;
  }, [callRpc, applyResult]);

  // Fetch on mount
  useEffect(() => {
    const t = setTimeout(fetchStreak, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refetch on focus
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
