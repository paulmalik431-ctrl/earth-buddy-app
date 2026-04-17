/**
 * useStreakSimple - Dead simple streak hook with CACHE-FIRST loading
 * 
 * Rules:
 * 1. First mine today → streak = 1 or increment by 1
 * 2. Mined yesterday + mine today → streak increments
 * 3. Already mined today → streak stays same
 * 4. Missed any day → reset to 1
 * 5. Cap at 730
 * 
 * PERFORMANCE: Shows cached value instantly, then refreshes from server.
 * FIX: Removed `streak` from callback deps to prevent re-render cascades.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getCache, setCache } from '@/lib/cache';

interface StreakStatus {
  today_day_key: string;
  current_streak_days: number;
  last_mined_day_key: string | null;
  already_mined_today?: boolean;
  error?: string;
}

interface UseStreakSimpleReturn {
  streak: number;
  isLoading: boolean;
  error: string | null;
  lastMinedDay: string | null;
  todayKey: string | null;
  fetchStreak: () => Promise<number>;
  checkin: () => Promise<number>;
}

const TIMEZONE = 'Africa/Nairobi';
const STREAK_CACHE_KEY = 'streak_simple_v1';

export function useStreakSimple(): UseStreakSimpleReturn {
  // Initialize from cache for instant display
  const cachedStreak = getCache<number>(STREAK_CACHE_KEY);
  const [streak, setStreak] = useState<number>(cachedStreak || 0);
  const [isLoading, setIsLoading] = useState(!cachedStreak);
  const [error, setError] = useState<string | null>(null);
  const [lastMinedDay, setLastMinedDay] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState<string | null>(null);
  
  const fetchingRef = useRef(false);
  const hasFetchedRef = useRef(false);
  // Use ref to access current streak without adding it to deps
  const streakRef = useRef(streak);
  streakRef.current = streak;

  /**
   * Fetch current streak from server (read-only)
   * STABLE callback — no state in dependency array
   */
  const fetchStreak = useCallback(async (): Promise<number> => {
    if (fetchingRef.current) return streakRef.current;
    
    fetchingRef.current = true;
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setStreak(0);
        setIsLoading(false);
        fetchingRef.current = false;
        return 0;
      }

      const { data, error: rpcError } = await supabase.rpc('streak_status_simple', {
        p_timezone: TIMEZONE
      });

      if (rpcError) {
        console.error('[StreakSimple] fetch error:', rpcError);
        setError(rpcError.message);
        setIsLoading(false);
        fetchingRef.current = false;
        return streakRef.current;
      }

      const result = data as unknown as StreakStatus;

      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        fetchingRef.current = false;
        return streakRef.current;
      }

      const newStreak = result.current_streak_days ?? 0;
      setStreak(newStreak);
      setLastMinedDay(result.last_mined_day_key);
      setTodayKey(result.today_day_key);
      setIsLoading(false);
      fetchingRef.current = false;
      
      setCache(STREAK_CACHE_KEY, newStreak, { ttl: 300000 });
      return newStreak;
    } catch (err) {
      console.error('[StreakSimple] fetch exception:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
      fetchingRef.current = false;
      return streakRef.current;
    }
  }, []); // STABLE — no deps that change

  /**
   * Check in for mining - applies all streak rules server-side
   */
  const checkin = useCallback(async (): Promise<number> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setError('Not authenticated');
        setIsLoading(false);
        return streakRef.current;
      }

      const { data, error: rpcError } = await supabase.rpc('streak_checkin_simple', {
        p_timezone: TIMEZONE
      });

      if (rpcError) {
        console.error('[StreakSimple] checkin error:', rpcError);
        setError(rpcError.message);
        setIsLoading(false);
        return streakRef.current;
      }

      const result = data as unknown as StreakStatus;
      
      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return streakRef.current;
      }

      const newStreak = result.current_streak_days ?? 1;
      setStreak(newStreak);
      setLastMinedDay(result.last_mined_day_key);
      setTodayKey(result.today_day_key);
      setIsLoading(false);
      
      setCache(STREAK_CACHE_KEY, newStreak, { ttl: 300000 });
      return newStreak;
    } catch (err) {
      console.error('[StreakSimple] checkin exception:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
      return streakRef.current;
    }
  }, []); // STABLE — no deps that change

  // Fetch on mount - DEFERRED to not block first paint
  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    
    const timer = setTimeout(fetchStreak, 100);
    return () => clearTimeout(timer);
  }, []);

  // Refetch on window focus (ensures fresh data)
  // fetchStreak is now STABLE so this effect doesn't re-register
  useEffect(() => {
    const handleFocus = () => fetchStreak();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchStreak]);

  return {
    streak,
    isLoading,
    error,
    lastMinedDay,
    todayKey,
    fetchStreak,
    checkin,
  };
}
