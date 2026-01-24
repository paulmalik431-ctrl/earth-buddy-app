/**
 * useStreakSimple - Dead simple streak hook
 * 
 * Rules:
 * 1. First mine today → streak = 1 or increment by 1
 * 2. Mined yesterday + mine today → streak increments
 * 3. Already mined today → streak stays same
 * 4. Missed any day → reset to 1
 * 5. Cap at 730
 * 
 * No caching. Always server truth.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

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

export function useStreakSimple(): UseStreakSimpleReturn {
  const [streak, setStreak] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastMinedDay, setLastMinedDay] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState<string | null>(null);
  
  const fetchingRef = useRef(false);

  /**
   * Fetch current streak from server (read-only)
   */
  const fetchStreak = useCallback(async (): Promise<number> => {
    // Prevent duplicate fetches
    if (fetchingRef.current) {
      return streak;
    }
    
    fetchingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.user) {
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
        return streak;
      }

      const result = data as unknown as StreakStatus;

      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        fetchingRef.current = false;
        return streak;
      }

      const newStreak = result.current_streak_days ?? 0;
      setStreak(newStreak);
      setLastMinedDay(result.last_mined_day_key);
      setTodayKey(result.today_day_key);
      setIsLoading(false);
      fetchingRef.current = false;
      
      console.log('[StreakSimple] fetched:', newStreak, 'last:', result.last_mined_day_key);
      return newStreak;
    } catch (err) {
      console.error('[StreakSimple] fetch exception:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
      fetchingRef.current = false;
      return streak;
    }
  }, [streak]);

  /**
   * Check in for mining - applies all streak rules server-side
   */
  const checkin = useCallback(async (): Promise<number> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.user) {
        setError('Not authenticated');
        setIsLoading(false);
        return streak;
      }

      const { data, error: rpcError } = await supabase.rpc('streak_checkin_simple', {
        p_timezone: TIMEZONE
      });

      if (rpcError) {
        console.error('[StreakSimple] checkin error:', rpcError);
        setError(rpcError.message);
        setIsLoading(false);
        return streak;
      }

      const result = data as unknown as StreakStatus;
      
      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return streak;
      }

      const newStreak = result.current_streak_days ?? 1;
      setStreak(newStreak);
      setLastMinedDay(result.last_mined_day_key);
      setTodayKey(result.today_day_key);
      setIsLoading(false);
      
      console.log('[StreakSimple] checkin result:', newStreak, 'already:', result.already_mined_today);
      return newStreak;
    } catch (err) {
      console.error('[StreakSimple] checkin exception:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
      return streak;
    }
  }, [streak]);

  // Fetch on mount
  useEffect(() => {
    fetchStreak();
  }, []);

  // Refetch on window focus (ensures fresh data)
  useEffect(() => {
    const handleFocus = () => {
      console.log('[StreakSimple] window focus - refetching');
      fetchStreak();
    };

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
