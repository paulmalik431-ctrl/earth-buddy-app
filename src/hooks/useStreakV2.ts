/**
 * STREAK HOOK - Clean, real-time streak system
 * 
 * Uses server-side transactional functions for tamper resistance.
 * Client only computes display state - all mutations go through edge function.
 */

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { admobService } from '@/services/admobService';
import { getCache, setCache } from '@/lib/cache';

// Milestones for celebration
const MILESTONES = [3, 7, 14, 30, 60, 90, 180, 365];

// Cache key
const STREAK_CACHE_KEY = 'streak_v3';

// Streak data shape from API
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
};

// Get user's timezone
function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function useStreakV2() {
  const { toast } = useToast();

  // Initialize from cache for instant display
  const cachedStreak = useMemo(() => getCache<StreakData>(STREAK_CACHE_KEY), []);
  const [streak, setStreak] = useState<StreakData>(cachedStreak || DEFAULT_STREAK);
  const [isLoading, setIsLoading] = useState(!cachedStreak);
  const [milestoneReached, setMilestoneReached] = useState<number | null>(null);

  const hasFetched = useRef(!!cachedStreak);
  const timezone = useMemo(() => getUserTimezone(), []);

  // Check for milestone
  const checkMilestone = useCallback((prev: number, next: number): number | null => {
    for (const m of MILESTONES) {
      if (prev < m && next >= m) return m;
    }
    return null;
  }, []);

  const clearMilestone = useCallback(() => setMilestoneReached(null), []);

  // Fetch streak status from server
  const fetchStreak = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('streak', {
        body: { action: 'status', timezone }
      });

      if (error) {
        console.error('[useStreak] Fetch error:', error);
        setIsLoading(false);
        return;
      }

      if (data?.success && data?.streak) {
        setStreak(data.streak);
        setCache(STREAK_CACHE_KEY, data.streak, { ttl: 2 * 60 * 1000 });
      }
    } catch (err) {
      console.error('[useStreak] Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [timezone]);

  // Check in (called when mining starts)
  const checkin = useCallback(async (): Promise<boolean> => {
    const previousStreak = streak.current;

    // Optimistic update
    setStreak(prev => ({
      ...prev,
      minedToday: true,
      status: 'full',
    }));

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

      const { data, error } = await supabase.functions.invoke('streak', {
        body: { action: 'checkin', timezone }
      });

      if (error || !data?.success) {
        console.error('[useStreak] Checkin error:', error || data?.error);
        await fetchStreak(); // Revert to server state
        return false;
      }

      if (data.streak) {
        setStreak(data.streak);
        setCache(STREAK_CACHE_KEY, data.streak, { ttl: 2 * 60 * 1000 });

        // Check milestone
        const milestone = checkMilestone(previousStreak, data.streak.current);
        if (milestone) {
          setMilestoneReached(milestone);
        }
      }

      if (data.message && !milestoneReached) {
        toast({
          title: '🔥 Streak updated!',
          description: data.message,
        });
      }

      return true;
    } catch (err) {
      console.error('[useStreak] Checkin exception:', err);
      await fetchStreak();
      return false;
    }
  }, [streak, timezone, toast, fetchStreak, checkMilestone, milestoneReached]);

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

    setIsLoading(true);

    try {
      // Show ad first
      toast({
        title: 'Watch a short video',
        description: 'Complete the ad to recover your streak',
      });

      try {
        await admobService.showInterstitialAd();
      } catch (e) {
        console.log('[useStreak] Ad failed, allowing recovery:', e);
      }

      const { data, error } = await supabase.functions.invoke('streak', {
        body: { action: 'recover', timezone }
      });

      if (error || !data?.success) {
        toast({
          title: 'Recovery failed',
          description: data?.error || 'Please try again.',
          variant: 'destructive',
        });
        return false;
      }

      if (data.streak) {
        setStreak(data.streak);
        setCache(STREAK_CACHE_KEY, data.streak, { ttl: 2 * 60 * 1000 });
      }

      toast({
        title: '🔥 Streak Recovered!',
        description: data.message || 'Your streak has been restored.',
      });

      return true;
    } catch (err) {
      console.error('[useStreak] Recovery error:', err);
      toast({
        title: 'Recovery failed',
        description: 'Please try again.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [streak, timezone, toast]);

  // Earn a streak freeze
  const earnFreeze = useCallback(async (): Promise<boolean> => {
    if (streak.freezesAvailable >= 2) {
      toast({
        title: 'Maximum freezes',
        description: 'You already have 2 freezes stored.',
      });
      return false;
    }

    setIsLoading(true);

    try {
      toast({
        title: 'Watch a short video',
        description: 'Complete the video to earn a streak freeze',
      });

      try {
        await admobService.showRewardedAd();
      } catch (e) {
        console.log('[useStreak] Ad failed:', e);
      }

      const { data, error } = await supabase.functions.invoke('streak', {
        body: { action: 'earn_freeze', timezone }
      });

      if (error || !data?.success) {
        toast({
          title: 'Could not earn freeze',
          description: data?.error || 'Please try again.',
          variant: 'destructive',
        });
        return false;
      }

      await fetchStreak();

      toast({
        title: '🧊 Streak Freeze Earned!',
        description: data.message,
      });

      return true;
    } catch (err) {
      console.error('[useStreak] Earn freeze error:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [streak, timezone, toast, fetchStreak]);

  // Initial fetch (deferred)
  useEffect(() => {
    if (hasFetched.current) return;

    const timer = setTimeout(() => {
      hasFetched.current = true;
      fetchStreak();
    }, 500);

    return () => clearTimeout(timer);
  }, [fetchStreak]);

  // Grace countdown timer
  const [graceRemaining, setGraceRemaining] = useState(streak.graceRemainingMs);

  useEffect(() => {
    if (streak.graceRemainingMs <= 0) {
      setGraceRemaining(0);
      return;
    }

    setGraceRemaining(streak.graceRemainingMs);

    const interval = setInterval(() => {
      setGraceRemaining(prev => {
        const next = prev - 1000;
        if (next <= 0) {
          clearInterval(interval);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [streak.graceRemainingMs]);

  // Computed helpers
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

    // Legacy compatibility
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
      recoveryExpiresIn: graceRemaining > 0 ? graceRemaining / (1000 * 60 * 60) : undefined,
    },
  };
}

// Re-export for backwards compatibility
export { useStreakV2 as useStreak };
