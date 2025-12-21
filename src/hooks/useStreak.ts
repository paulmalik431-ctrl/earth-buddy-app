import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { admobService } from '@/services/admobService';
import { notificationService } from '@/services/notificationService';
import type { StreakData } from '@/components/mining/StreakAchievementCard';
import { getCache, setCache } from '@/lib/cache';

const MILESTONES = [3, 7, 14, 30, 60, 90, 180, 365];
const STREAK_CACHE_KEY = 'user_streak_data';

const DEFAULT_STREAK_DATA: StreakData = {
  miningStreak: 0,
  miningStreakBest: 0,
  impactStreak: 0,
  impactStreakBest: 0,
  streakStatus: 'full',
  freezesAvailable: 0,
  nextMilestone: 3,
  daysToNextMilestone: 3,
  currentBoost: 0,
  canRecover: false,
};

export function useStreak() {
  const { toast } = useToast();
  
  // Initialize from cache for instant display
  const cachedStreak = useMemo(() => getCache<StreakData>(STREAK_CACHE_KEY), []);
  const [streakData, setStreakData] = useState<StreakData>(cachedStreak || DEFAULT_STREAK_DATA);
  const [isLoading, setIsLoading] = useState(!cachedStreak);
  const [error, setError] = useState<string | null>(null);
  const [milestoneReached, setMilestoneReached] = useState<number | null>(null);
  const hasScheduledNotification = useRef(false);
  const hasFetchedStreak = useRef(!!cachedStreak);

  // Check if a milestone was just reached
  const checkMilestone = useCallback((previousStreak: number, newStreak: number): number | null => {
    for (const milestone of MILESTONES) {
      if (previousStreak < milestone && newStreak >= milestone) {
        return milestone;
      }
    }
    return null;
  }, []);

  const clearMilestone = useCallback(() => {
    setMilestoneReached(null);
  }, []);

  const fetchStreak = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }

      const { data, error: invokeError } = await supabase.functions.invoke('manage-streak', {
        body: { action: 'get_status' }
      });

      if (invokeError) {
        console.error('Error fetching streak:', invokeError);
        setError('Failed to fetch streak');
        setIsLoading(false);
        return;
      }

      if (data?.success && data?.streak) {
        setStreakData(data.streak);
        setCache(STREAK_CACHE_KEY, data.streak, { ttl: 2 * 60 * 1000 }); // 2 min cache
        setError(null);
        
        // Schedule streak risk notification if at_risk
        if (data.streak.streakStatus === 'at_risk' && !hasScheduledNotification.current) {
          hasScheduledNotification.current = true;
          // Schedule reminder for 4 hours from now
          notificationService.scheduleStreakRiskReminder(data.streak.miningStreak, 4 * 60 * 60 * 1000);
        } else if (data.streak.streakStatus === 'full') {
          hasScheduledNotification.current = false;
        }
      }
    } catch (err) {
      console.error('Error in fetchStreak:', err);
      setError('Failed to fetch streak');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const checkin = useCallback(async (streakType: 'mining' | 'impact' = 'mining') => {
    setIsLoading(true);
    
    // Optimistic update
    const previousData = { ...streakData };
    setStreakData(prev => ({
      ...prev,
      miningStreak: streakType === 'mining' ? prev.miningStreak + 1 : prev.miningStreak,
      impactStreak: streakType === 'impact' ? prev.impactStreak + 1 : prev.impactStreak,
      streakStatus: 'full',
    }));

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setStreakData(previousData);
        toast({
          title: "Sign in required",
          description: "Please sign in to track your streak.",
          variant: "destructive",
        });
        return false;
      }

      const { data, error: invokeError } = await supabase.functions.invoke('manage-streak', {
        body: { action: 'checkin', streakType }
      });

      if (invokeError || !data?.success) {
        console.error('Check-in failed:', invokeError || data?.error);
        setStreakData(previousData);
        toast({
          title: "Check-in failed",
          description: data?.error || "Please try again.",
          variant: "destructive",
        });
        return false;
      }

      if (data.streak) {
        // Check if a milestone was reached
        const milestone = checkMilestone(previousData.miningStreak, data.streak.miningStreak);
        if (milestone) {
          setMilestoneReached(milestone);
        }
        
        setStreakData(data.streak);
      }

      if (data.message && !milestoneReached) {
        toast({
          title: "Streak updated!",
          description: data.message,
        });
      }

      return true;
    } catch (err) {
      console.error('Error in checkin:', err);
      setStreakData(previousData);
      toast({
        title: "Check-in failed",
        description: "Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [streakData, toast]);

  const recover = useCallback(async (streakType: 'mining' | 'impact' = 'mining') => {
    setIsLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to recover your streak.",
          variant: "destructive",
        });
        return false;
      }

      // Check 7-day cooldown on client side first
      const { data: streakRecord } = await supabase
        .from('user_streaks')
        .select('last_recovery_used_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (streakRecord?.last_recovery_used_at) {
        const lastRecovery = new Date(streakRecord.last_recovery_used_at);
        const daysSinceRecovery = (Date.now() - lastRecovery.getTime()) / (1000 * 60 * 60 * 24);
        
        if (daysSinceRecovery < 7) {
          const daysRemaining = Math.ceil(7 - daysSinceRecovery);
          toast({
            title: "Recovery on cooldown",
            description: `You can recover your streak again in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}.`,
            variant: "destructive",
          });
          return false;
        }
      }

      // Show interstitial ad before recovery
      toast({
        title: "Watch a short video",
        description: "Complete the ad to recover your streak",
      });

      try {
        await admobService.showInterstitialAd();
      } catch (e) {
        console.log('[useStreak] Interstitial failed, continuing recovery:', e);
        // Still allow recovery even if ad fails (for development/testing)
      }

      const { data, error: invokeError } = await supabase.functions.invoke('manage-streak', {
        body: { action: 'recover', streakType }
      });

      if (invokeError || !data?.success) {
        console.error('Recovery failed:', invokeError || data?.error);
        toast({
          title: "Recovery failed",
          description: data?.error || "Please try again.",
          variant: "destructive",
        });
        return false;
      }

      if (data.streak) {
        setStreakData(data.streak);
      }

      toast({
        title: "🔥 Streak Recovered!",
        description: data.message || "Your streak has been restored.",
      });

      return true;
    } catch (err) {
      console.error('Error in recover:', err);
      toast({
        title: "Recovery failed",
        description: "Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const earnFreeze = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to earn streak freezes.",
          variant: "destructive",
        });
        return false;
      }

      // Check if already at max freezes
      if (streakData.freezesAvailable >= 2) {
        toast({
          title: "Maximum freezes",
          description: "You already have the maximum 2 freezes stored.",
        });
        return false;
      }

      // Show rewarded ad
      toast({
        title: "Watch a short video",
        description: "Complete the video to earn your streak freeze",
      });

      try {
        await admobService.showRewardedAd();
      } catch (e) {
        console.log('[useStreak] Rewarded ad failed:', e);
        // In development, still allow earning freeze
      }

      const { data, error: invokeError } = await supabase.functions.invoke('manage-streak', {
        body: { action: 'earn_freeze' }
      });

      if (invokeError || !data?.success) {
        toast({
          title: "Couldn't earn freeze",
          description: data?.error || "Please try again.",
          variant: "destructive",
        });
        return false;
      }

      // Refresh streak data
      await fetchStreak();

      if (data.message) {
        toast({
          title: "🧊 Streak Freeze Earned!",
          description: data.message,
        });
      }

      return true;
    } catch (err) {
      console.error('Error earning freeze:', err);
      toast({
        title: "Failed to earn freeze",
        description: "Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchStreak, toast, streakData.freezesAvailable]);

  const updateTimezone = useCallback(async (timezone: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data, error: invokeError } = await supabase.functions.invoke('manage-streak', {
        body: { action: 'update_timezone', timezone }
      });

      if (invokeError || !data?.success) {
        toast({
          title: "Couldn't update timezone",
          description: data?.error || "Please try again.",
          variant: "destructive",
        });
        return false;
      }

      toast({
        title: "Timezone updated",
        description: data.message,
      });

      return true;
    } catch (err) {
      console.error('Error updating timezone:', err);
      return false;
    }
  }, [toast]);

  // Deferred fetch - only if no cache, and delayed to reduce initial load
  useEffect(() => {
    if (hasFetchedStreak.current) return;
    
    const timer = setTimeout(() => {
      hasFetchedStreak.current = true;
      fetchStreak();
    }, 1000); // Delay 1s for faster initial render
    
    return () => clearTimeout(timer);
  }, [fetchStreak]);

  return {
    streakData,
    isLoading,
    error,
    milestoneReached,
    fetchStreak,
    checkin,
    recover,
    earnFreeze,
    updateTimezone,
    clearMilestone,
  };
}