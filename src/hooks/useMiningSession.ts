import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { notificationService } from '@/services/notificationService';
import { pushService } from '@/services/pushService';
import { useTransactionLogger } from '@/hooks/useTransactionLogger';
import { getCache, setCache, CACHE_KEYS } from '@/lib/cache';
import { sendMiningEndedNotification, logNotificationEvent } from '@/hooks/useNotifications';

type RewardCallback = (amount: number) => void;
type StreakCallback = (newStreak: number) => void;

interface MiningSession {
  id: string;
  started_at: string;
  ends_at: string;
  status: 'active' | 'ended' | 'expired';
  earned_points: number;
  streak_day: number;
}

// Cache key for boost multiplier
const BOOST_CACHE_KEY = 'user_boost_multiplier';

export const useMiningSession = (onReward?: RewardCallback, onStreakUpdate?: StreakCallback) => {
  const [isMining, setIsMining] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [currentSession, setCurrentSession] = useState<MiningSession | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [liveEarnings, setLiveEarnings] = useState<number>(0);
  // Base rate: 0.1 ECOIN per 24h = 0.004166666666666667 ECOIN/hour
  // 10 consecutive days = 1.0 ECOIN from base mining
  const BASE_DAILY_ECOIN = 0.1;
  const BASE_HOURLY_RATE = BASE_DAILY_ECOIN / 24; // 0.004166666666666667
  
  const [baseMiningRate, setBaseMiningRate] = useState<number>(BASE_HOURLY_RATE);
  
  // Initialize boost from cache for instant display
  const cachedBoost = getCache<number>(BOOST_CACHE_KEY);
  const [boostMultiplier, setBoostMultiplier] = useState<number>(cachedBoost || 1);
  
  const { toast } = useToast();
  const { logTransaction } = useTransactionLogger();
  const hasFetchedBoosts = useRef(false);

  // Calculate effective mining rate with boost
  const miningRate = baseMiningRate * boostMultiplier;

  // Fetch active boosts - DEFERRED, runs only once after initial render
  const fetchActiveBoosts = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const now = new Date().toISOString();
      const { data: boosts } = await supabase
        .from('boosts')
        .select('value, expires_at')
        .eq('user_id', user.id)
        .gt('expires_at', now)
        .order('value', { ascending: false })
        .limit(1);

      if (boosts && boosts.length > 0) {
        setBoostMultiplier(boosts[0].value);
        setCache(BOOST_CACHE_KEY, boosts[0].value, { ttl: 60000 }); // 1 min cache
      } else {
        setBoostMultiplier(1);
      }
    } catch (error) {
      console.error('Error fetching boosts:', error);
    }
  }, []);

  // Defer boost fetch - only runs once, 2s after mount for faster initial load
  useEffect(() => {
    if (hasFetchedBoosts.current) return;
    const timer = setTimeout(() => {
      hasFetchedBoosts.current = true;
      fetchActiveBoosts();
    }, 2000);
    return () => clearTimeout(timer);
  }, [fetchActiveBoosts]);

  // Load existing session on mount
  useEffect(() => {
    const loadSession = async () => {
      const token = localStorage.getItem('mining_session_token');
      if (!token) return;

      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: sessions } = await supabase
          .from('mining_sessions')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .order('started_at', { ascending: false })
          .limit(1);

        if (sessions && sessions.length > 0) {
          const session = sessions[0];
          setCurrentSession(session);
          setSessionToken(token);
          setIsMining(true);
        } else {
          localStorage.removeItem('mining_session_token');
        }
      } catch (error) {
        console.error('Error loading session:', error);
      }
    };

    loadSession();
  }, []);

  const handleStopMining = useCallback(async () => {
    if (!sessionToken) return;

    try {
      const authToken = (await supabase.auth.getSession()).data.session?.access_token;
      
      const response = await fetch(
        'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/end_session',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            session_token: sessionToken,
          }),
        }
      );

      const data = await response.json();
      const earnedAmount = data.added_points || 0;
      
      // Log the mining earnings
      if (earnedAmount > 0) {
        await logTransaction(earnedAmount, 'mining', `Completed 24-hour mining session`);
      }
      
      setIsMining(false);
      setCurrentSession(null);
      setSessionToken(null);
      localStorage.removeItem('mining_session_token');

      // Trigger reward animation
      if (onReward && earnedAmount > 0) {
        onReward(earnedAmount);
      }

      // Cancel scheduled mining notifications
      await notificationService.cancelAllNotifications();

      toast({
        title: "✨ Mining Complete!",
        description: `Earned ${earnedAmount.toFixed(6)} ECOIN`,
      });
    } catch (error) {
      console.error('Error stopping mining:', error);
    }
  }, [sessionToken, toast, onReward, logTransaction]);

  // Store handleStopMining in a ref to avoid dependency issues
  const handleStopMiningRef = useRef(handleStopMining);
  handleStopMiningRef.current = handleStopMining;

  // Update countdown timer and live earnings
  // Use a single interval with ref to minimize rerenders
  const updateCounterRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!currentSession || !isMining) {
      setTimeRemaining(0);
      setLiveEarnings(0);
      if (updateCounterRef.current) {
        clearInterval(updateCounterRef.current);
        updateCounterRef.current = null;
      }
      return;
    }

    // Precompute static values once
    const startedAt = new Date(currentSession.started_at).getTime();
    const endsAt = new Date(currentSession.ends_at).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const remaining = Math.max(0, endsAt - now);
      
      // Only update state if values changed significantly
      setTimeRemaining(prev => {
        // Avoid unnecessary updates
        if (Math.abs(prev - remaining) < 100) return prev;
        return remaining;
      });

      // Calculate live earnings
      const elapsedMs = now - startedAt;
      const elapsedHours = elapsedMs / 3600000; // Pre-divided for efficiency
      const boostedEarnings = BASE_HOURLY_RATE * elapsedHours * boostMultiplier;
      setLiveEarnings(boostedEarnings);

      // Auto-stop when timer reaches 0
      if (remaining <= 0 && isMining) {
        // Send push notification via edge function before stopping
        sendMiningEndedNotification().catch(e => 
          console.log('[useMiningSession] Mining ended push failed:', e)
        );
        
        // Log analytics event
        logNotificationEvent('mining_ended', 'push', { triggered_by: 'timer' }).catch(() => {});
        
        handleStopMiningRef.current();
      }
    };

    // Initial update
    updateTimer();
    
    // Update every second
    updateCounterRef.current = setInterval(updateTimer, 1000);

    return () => {
      if (updateCounterRef.current) {
        clearInterval(updateCounterRef.current);
        updateCounterRef.current = null;
      }
    };
  }, [currentSession, isMining, boostMultiplier]);

  const startMining = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to start mining",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Check for existing active session first
      const { data: existingSessions } = await supabase
        .from('mining_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('started_at', { ascending: false })
        .limit(1);

      if (existingSessions && existingSessions.length > 0) {
        const session = existingSessions[0];
        const endsAt = new Date(session.ends_at).getTime();
        const now = new Date().getTime();
        
        // Only resume if session hasn't expired
        if (endsAt > now) {
          setCurrentSession(session);
          setIsMining(true);
          const storedToken = localStorage.getItem('mining_session_token');
          if (storedToken) {
            setSessionToken(storedToken);
          }
          toast({
            title: '⚡ Session Resumed',
            description: 'Your mining session is continuing in the background',
          });
          setIsLoading(false);
          return;
        }
      }

      const { data, error: startErr } = await supabase.functions.invoke('start_session', {
        body: {
          device_key: 'web_dashboard',
          fingerprint: navigator.userAgent,
        },
      });

      if (startErr) {
        throw new Error(startErr.message || 'Failed to start session');
      }
      if (!data) {
        throw new Error('Failed to start session');
      }

      setSessionToken(data.session_token);
      setCurrentSession(data.session);
      setIsMining(true);
      localStorage.setItem('mining_session_token', data.session_token);

      setBaseMiningRate(data.effective_rate_per_hour || BASE_HOURLY_RATE);
      // Refresh boosts after starting session
      fetchActiveBoosts();

      // Streak checkin is now handled by PiHeader after startMining completes
      // This ensures the UI can properly await the checkin and update state

      // Schedule SERVER-SIDE push notification for when mining ends
      // This will arrive even if the app is closed/backgrounded/killed
      const sessionEndTime = new Date(data.session.ends_at);
      pushService.scheduleMiningEndReminder(sessionEndTime).catch(e => {
        console.log('[useMiningSession] Server push schedule failed, using local fallback');
      });
      
      // Also schedule local notification as fallback (only works if app is open)
      const sessionLengthMs = data.session_length_hours * 60 * 60 * 1000;
      notificationService.scheduleMiningEndNotification(sessionLengthMs);
      // Check if this is user's first session and they were referred
      if (data.is_first_session) {
        try {
          const { data: userData } = await supabase
            .from('users')
            .select('referred_by')
            .eq('id', user.id)
            .maybeSingle();

          if (userData?.referred_by) {
            // Award boost to both inviter and invitee
            const { data: boostData, error: boostErr } = await supabase.functions.invoke(
              'award-referral-boost',
              {
                body: {
                  inviter_id: userData.referred_by,
                  invitee_id: user.id,
                  action: 'award_boost',
                },
              }
            );

            if (boostErr) {
              throw new Error(boostErr.message || 'Failed to award referral boost');
            }

            if (boostData?.success) {
              toast({
                title: "🎉 Referral Bonus!",
                description: `You both earned ${boostData.boost_minutes} min boost time!`,
              });
            }
          }
        } catch (refError) {
          console.error('Error processing referral boost:', refError);
        }
      }
      
      toast({
        title: "⚡ Mining Started!",
        description: `Mining at ${data.effective_rate_per_hour.toFixed(6)} ECOIN/hour`,
      });
    } catch (error: any) {
      console.error('Error starting mining:', error);
      const message = error?.message || '';
      
      toast({
        title: 'Failed to start mining',
        description: message || 'Unable to start mining',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast, logTransaction, fetchActiveBoosts]);

  const formatTimeRemaining = useCallback(() => {
    if (!timeRemaining) return '00:00:00';
    
    const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);
    
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, [timeRemaining]);

  const getProgress = useCallback(() => {
    if (!currentSession) return 0;
    
    const startTime = new Date(currentSession.started_at).getTime();
    const endTime = new Date(currentSession.ends_at).getTime();
    const now = new Date().getTime();
    const total = endTime - startTime;
    const elapsed = now - startTime;
    
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  }, [currentSession]);

  return {
    isMining,
    isLoading,
    currentSession,
    timeRemaining,
    liveEarnings,
    miningRate,
    boostMultiplier,
    formatTimeRemaining,
    getProgress,
    startMining,
    stopMining: handleStopMining,
  };
};
