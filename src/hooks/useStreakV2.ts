/**
 * STREAK HOOK V2 - TikTok-like streak system
 * 
 * Uses server-side RPC functions for tamper resistance.
 * ALWAYS revalidates from server - never uses stale cache.
 * Uses Africa/Nairobi timezone for day boundaries.
 * 
 * Backend RPCs:
 * - streak_status(p_timezone): Get current status
 * - streak_checkin(p_timezone): Record mining for today
 * - streak_recover(p_timezone): Recover broken streak after ad
 * 
 * TikTok-like behavior:
 * - Streak counts consecutive days of mining
 * - If you miss exactly 1 day, streak becomes "broken" with 24h recovery window
 * - Watching an ad within the window recovers the streak
 * - Missing 2+ days resets streak to 1 on next check-in
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { admobService } from '@/services/admobService';

// Constants
const TIMEZONE = 'Africa/Nairobi';
const MILESTONES = [3, 7, 14, 30, 60, 90, 180, 365, 500, 730];

// Streak data shape for UI
export interface StreakData {
  current: number;
  best: number;
  status: 'full' | 'at_risk' | 'broken' | 'none';
  minedToday: boolean;
  canRecover: boolean;
  streakBeforeBreak: number;
  graceRemainingMs: number;
  freezesAvailable: number;
  recoveryCount: number;
  nextMilestone: number;
  daysToNextMilestone: number;
  currentBoost: number;
  todayDayKey: string;
}

// Raw server response from RPCs
interface ServerStreakResponse {
  today_day_key: string;
  current_streak_days: number;
  last_mined_day_key: string | null;
  is_broken: boolean;
  can_recover: boolean;
  recovery_seconds_left: number;
  diff_days: number | null;
  best_streak?: number;
}

const DEFAULT_STREAK: StreakData = {
  current: 0,
  best: 0,
  status: 'none',
  minedToday: false,
  canRecover: false,
  streakBeforeBreak: 0,
  graceRemainingMs: 0,
  freezesAvailable: 0,
  recoveryCount: 0,
  nextMilestone: 3,
  daysToNextMilestone: 3,
  currentBoost: 0,
  todayDayKey: '',
};

// Helper functions
function getNextMilestone(currentStreak: number): number {
  return MILESTONES.find(m => m > currentStreak) || currentStreak + 100;
}

function getStreakBoost(days: number): number {
  if (days >= 365) return 0.50;
  if (days >= 200) return 0.40;
  if (days >= 100) return 0.30;
  if (days >= 60) return 0.25;
  if (days >= 30) return 0.20;
  if (days >= 14) return 0.15;
  if (days >= 7) return 0.10;
  if (days >= 3) return 0.05;
  return 0;
}

function parseServerResponse(data: ServerStreakResponse): StreakData {
  const current = data.current_streak_days || 0;
  const isBroken = data.is_broken === true;
  const canRecover = data.can_recover === true;
  const recoverySecondsLeft = data.recovery_seconds_left || 0;
  const todayKey = data.today_day_key || '';
  const lastMinedDayKey = data.last_mined_day_key || '';
  const best = data.best_streak || current;
  
  // Determine status based on server response
  let status: 'full' | 'at_risk' | 'broken' | 'none' = 'none';
  const minedToday = lastMinedDayKey === todayKey;
  
  if (isBroken) {
    // Streak is broken - show recovery UI if available
    status = 'broken';
  } else if (current > 0) {
    // Active streak - check if mined today
    status = minedToday ? 'full' : 'at_risk';
  } else {
    // No streak yet
    status = 'none';
  }
  
  const nextMilestone = getNextMilestone(current);
  
  console.log('[StreakV2] Parsed:', { 
    current, best, isBroken, canRecover, status, minedToday, 
    todayKey, lastMinedDayKey, recoverySecondsLeft 
  });
  
  return {
    current,
    best,
    status,
    minedToday,
    canRecover,
    streakBeforeBreak: current, // In broken state, current still holds the streak value
    graceRemainingMs: recoverySecondsLeft * 1000,
    freezesAvailable: 0,
    recoveryCount: 0,
    nextMilestone,
    daysToNextMilestone: nextMilestone - current,
    currentBoost: getStreakBoost(current),
    todayDayKey: todayKey,
  };
}

export function useStreakV2() {
  const { toast } = useToast();

  // Get current day key for cache validation and midnight detection
  const getCurrentDayKey = useCallback(() => {
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      return formatter.format(new Date());
    } catch {
      return new Date().toISOString().split('T')[0];
    }
  }, []);

  // State - always start fresh, server is source of truth
  const [streak, setStreak] = useState<StreakData>(DEFAULT_STREAK);
  const [isLoading, setIsLoading] = useState(true);
  const [milestoneReached, setMilestoneReached] = useState<number | null>(null);
  const [graceRemaining, setGraceRemaining] = useState(0);
  
  const isMountedRef = useRef(true);
  const lastFetchRef = useRef<number>(0);
  const dayKeyRef = useRef<string>(getCurrentDayKey());
  const fetchInProgressRef = useRef(false);

  // Check for milestone
  const checkMilestone = useCallback((prev: number, next: number): number | null => {
    for (const m of MILESTONES) {
      if (prev < m && next >= m) return m;
    }
    return null;
  }, []);

  const clearMilestone = useCallback(() => setMilestoneReached(null), []);

  // Fetch streak status from server - ALWAYS fetches fresh data
  const fetchStreak = useCallback(async (force = false): Promise<StreakData | null> => {
    // Prevent concurrent fetches
    if (fetchInProgressRef.current && !force) {
      console.log('[StreakV2] Fetch already in progress');
      return streak;
    }
    
    const now = Date.now();
    
    // Debounce rapid calls (within 500ms) unless forced
    if (!force && now - lastFetchRef.current < 500) {
      console.log('[StreakV2] Debouncing fetch');
      return streak;
    }
    
    fetchInProgressRef.current = true;
    lastFetchRef.current = now;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('[StreakV2] No authenticated user');
        if (isMountedRef.current) setIsLoading(false);
        return null;
      }

      console.log('[StreakV2] Fetching streak_status from server...');
      const { data, error } = await supabase.rpc('streak_status', {
        p_timezone: TIMEZONE,
      });

      if (error) {
        console.error('[StreakV2] RPC error:', error);
        if (isMountedRef.current) setIsLoading(false);
        return null;
      }

      const serverData = data as unknown as ServerStreakResponse;
      const parsed = parseServerResponse(serverData);
      console.log('[StreakV2] Server response:', parsed);
      
      if (isMountedRef.current) {
        setStreak(parsed);
        setGraceRemaining(parsed.graceRemainingMs);
        
        // Track day key for midnight detection
        const newDayKey = serverData.today_day_key || '';
        if (dayKeyRef.current && dayKeyRef.current !== newDayKey) {
          console.log('[StreakV2] Day changed:', dayKeyRef.current, '->', newDayKey);
        }
        dayKeyRef.current = newDayKey;
      }
      
      return parsed;
    } catch (err) {
      console.error('[StreakV2] Fetch error:', err);
      return null;
    } finally {
      fetchInProgressRef.current = false;
      if (isMountedRef.current) setIsLoading(false);
    }
  }, [streak]);

  // Check in (called when mining starts)
  const checkin = useCallback(async (): Promise<boolean> => {
    const previousStreak = streak.current;
    console.log('[StreakV2] Calling streak_checkin...');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: 'Sign in required',
          description: 'Please sign in to track your streak.',
          variant: 'destructive',
        });
        return false;
      }

      const { data, error } = await supabase.rpc('streak_checkin', {
        p_timezone: TIMEZONE,
      });

      if (error) {
        console.error('[StreakV2] Checkin RPC error:', error);
        toast({
          title: 'Streak update failed',
          description: error.message,
          variant: 'destructive',
        });
        return false;
      }

      const serverData = data as unknown as ServerStreakResponse;
      const parsed = parseServerResponse(serverData);
      console.log('[StreakV2] Checkin result:', parsed);
      
      if (isMountedRef.current) {
        setStreak(parsed);
        setGraceRemaining(parsed.graceRemainingMs);
        
        // Check milestone
        const milestone = checkMilestone(previousStreak, parsed.current);
        if (milestone) {
          setMilestoneReached(milestone);
        }
        
        // Show toast for streak update
        if (parsed.current > previousStreak && !parsed.canRecover) {
          toast({
            title: '🔥 Streak updated!',
            description: `You're on a ${parsed.current}-day streak!`,
          });
        } else if (parsed.status === 'broken' && parsed.canRecover) {
          toast({
            title: '⚠️ Streak at risk!',
            description: 'You missed a day. Watch an ad to recover within 24 hours.',
            variant: 'destructive',
          });
        }
      }

      return true;
    } catch (err) {
      console.error('[StreakV2] Checkin error:', err);
      return false;
    }
  }, [streak, toast, checkMilestone]);

  // Recover streak (requires watching ad)
  const recover = useCallback(async (): Promise<boolean> => {
    if (!streak.canRecover) {
      toast({
        title: 'Cannot recover',
        description: 'Recovery window has expired.',
        variant: 'destructive',
      });
      return false;
    }

    console.log('[StreakV2] Starting recovery...');
    setIsLoading(true);
    const previousStreak = streak.current;

    try {
      // Show ad first
      toast({
        title: 'Watch a short video',
        description: 'Complete the ad to recover your streak',
      });

      try {
        await admobService.showInterstitialAd();
      } catch (e) {
        console.log('[StreakV2] Ad failed, allowing recovery anyway:', e);
      }

      const { data, error } = await supabase.rpc('streak_recover', {
        p_timezone: TIMEZONE,
      });

      if (error) {
        console.error('[StreakV2] Recover RPC error:', error);
        toast({
          title: 'Recovery failed',
          description: error.message,
          variant: 'destructive',
        });
        return false;
      }

      const serverData = data as unknown as ServerStreakResponse;
      const parsed = parseServerResponse(serverData);
      console.log('[StreakV2] Recover result:', parsed);
      
      if (isMountedRef.current) {
        setStreak(parsed);
        setGraceRemaining(0);
        
        // Check milestone after recovery
        const milestone = checkMilestone(previousStreak, parsed.current);
        if (milestone) {
          setMilestoneReached(milestone);
        }
      }

      toast({
        title: '🔥 Streak Recovered!',
        description: `Your ${parsed.current}-day streak continues!`,
      });

      return true;
    } catch (err) {
      console.error('[StreakV2] Recovery error:', err);
      toast({
        title: 'Recovery failed',
        description: 'Please try again.',
        variant: 'destructive',
      });
      return false;
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  }, [streak, toast, checkMilestone]);

  // Earn a streak freeze (placeholder - not implemented in new schema)
  const earnFreeze = useCallback(async (): Promise<boolean> => {
    toast({
      title: 'Coming soon',
      description: 'Streak freezes will be available soon.',
    });
    return false;
  }, [toast]);

  // Initial fetch on mount - ALWAYS fetch fresh data
  useEffect(() => {
    isMountedRef.current = true;
    
    console.log('[StreakV2] Mount: fetching fresh data...');
    setIsLoading(true);
    fetchStreak(true);
    
    return () => {
      isMountedRef.current = false;
    };
  }, []); // Empty deps - only run on mount

  // Revalidate on window focus, online, and visibility change
  useEffect(() => {
    const handleFocus = () => {
      console.log('[StreakV2] Window focused, revalidating...');
      fetchStreak(true);
    };

    const handleOnline = () => {
      console.log('[StreakV2] Network online, revalidating...');
      fetchStreak(true);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        console.log('[StreakV2] App visible, revalidating...');
        fetchStreak(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchStreak]);

  // Midnight watcher - detect day change while app is open
  useEffect(() => {
    const checkMidnight = () => {
      const todayKey = getCurrentDayKey();
      
      if (dayKeyRef.current && dayKeyRef.current !== todayKey) {
        console.log('[StreakV2] Midnight crossed, refetching...', dayKeyRef.current, '->', todayKey);
        dayKeyRef.current = todayKey;
        fetchStreak(true);
      }
    };

    // Check every 30 seconds for midnight crossing
    const interval = setInterval(checkMidnight, 30000);
    return () => clearInterval(interval);
  }, [fetchStreak, getCurrentDayKey]);

  // Grace/recovery countdown timer
  useEffect(() => {
    if (graceRemaining <= 0 || !streak.canRecover) return;

    const interval = setInterval(() => {
      setGraceRemaining(prev => {
        const next = prev - 1000;
        if (next <= 0) {
          // Recovery window expired, refetch status
          console.log('[StreakV2] Recovery window expired, refetching...');
          fetchStreak(true);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [graceRemaining, streak.canRecover, fetchStreak]);

  // Format grace remaining as HH:MM:SS
  const graceHours = Math.floor(graceRemaining / (1000 * 60 * 60));
  const graceMinutes = Math.floor((graceRemaining % (1000 * 60 * 60)) / (1000 * 60));
  const graceSeconds = Math.floor((graceRemaining % (1000 * 60)) / 1000);
  const graceFormatted = graceRemaining > 0
    ? `${String(graceHours).padStart(2, '0')}:${String(graceMinutes).padStart(2, '0')}:${String(graceSeconds).padStart(2, '0')}`
    : null;

  return {
    // Data
    streak,
    isLoading,
    milestoneReached,
    graceRemaining,
    graceFormatted,

    // Actions
    fetchStreak,
    checkin,
    recover,
    earnFreeze,
    clearMilestone,

    // Legacy compatibility for StreakCardV2
    streakData: {
      miningStreak: streak.current,
      miningStreakBest: streak.best,
      impactStreak: 0,
      impactStreakBest: 0,
      streakStatus: streak.status === 'none' ? 'broken' : streak.status,
      freezesAvailable: streak.freezesAvailable,
      nextMilestone: streak.nextMilestone,
      daysToNextMilestone: streak.daysToNextMilestone,
      currentBoost: streak.currentBoost,
      canRecover: streak.canRecover,
      recoveryExpiresIn: graceRemaining > 0 ? graceRemaining / 1000 : undefined,
    },
  };
}

// Re-export for backwards compatibility
export { useStreakV2 as useStreak };
