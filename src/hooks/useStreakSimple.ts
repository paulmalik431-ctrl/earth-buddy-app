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

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getUserCache, setUserCache } from '@/lib/cache';
import { useAuthSession } from '@/hooks/useAuthSession';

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
  const { userId, isAuthenticated, isLoading: authLoading } = useAuthSession();

  // Initialize from cache for instant display
  const cachedStreak = useMemo(
    () => getUserCache<number>(userId, STREAK_CACHE_KEY),
    [userId]
  );
  const [streak, setStreak] = useState<number>(cachedStreak || 0);
  const [isLoading, setIsLoading] = useState(Boolean(userId) && cachedStreak === null);
  const [error, setError] = useState<string | null>(null);
  const [lastMinedDay, setLastMinedDay] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState<string | null>(null);
  
  const fetchingRef = useRef(false);
  // Use ref to access current streak without adding it to deps
  const streakRef = useRef(streak);
  streakRef.current = streak;

  useEffect(() => {
    if (!userId) {
      setStreak(0);
      setIsLoading(false);
      setError(null);
      setLastMinedDay(null);
      setTodayKey(null);
      fetchingRef.current = false;
      return;
    }

    setStreak(cachedStreak || 0);
    setIsLoading(cachedStreak === null);
    setError(null);
    setLastMinedDay(null);
    setTodayKey(null);
  }, [cachedStreak, userId]);

  /**
   * Fetch current streak from server (read-only)
   * STABLE callback — no state in dependency array
   */
  const fetchStreak = useCallback(async (): Promise<number> => {
    if (fetchingRef.current) return streakRef.current;
    if (authLoading) return streakRef.current;
    
    fetchingRef.current = true;
    setError(null);

    try {
      if (!userId || !isAuthenticated) {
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
      
      setUserCache(userId, STREAK_CACHE_KEY, newStreak, { ttl: 300000 });
      return newStreak;
    } catch (err) {
      console.error('[StreakSimple] fetch exception:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
      fetchingRef.current = false;
      return streakRef.current;
    }
  }, [authLoading, isAuthenticated, userId]);

  /**
   * Check in for mining - applies all streak rules server-side
   */
  const checkin = useCallback(async (): Promise<number> => {
    if (authLoading) return streakRef.current;

    setIsLoading(true);
    setError(null);

    try {
      if (!userId || !isAuthenticated) {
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
      
      setUserCache(userId, STREAK_CACHE_KEY, newStreak, { ttl: 300000 });
      return newStreak;
    } catch (err) {
      console.error('[StreakSimple] checkin exception:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
      return streakRef.current;
    }
  }, [authLoading, isAuthenticated, userId]);

  // Fetch once auth is ready for the current user
  useEffect(() => {
    if (authLoading || !userId) return;
    
    const timer = setTimeout(fetchStreak, 100);
    return () => clearTimeout(timer);
  }, [authLoading, fetchStreak, userId]);

  // Refetch on window focus (ensures fresh data)
  useEffect(() => {
    const handleFocus = () => {
      if (userId) fetchStreak();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchStreak, userId]);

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
