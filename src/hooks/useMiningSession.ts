import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useTransactionLogger } from '@/hooks/useTransactionLogger';
import { getCache, setCache, getUserCache, setUserCache, CACHE_KEYS } from '@/lib/cache';
import { getCachedUser } from '@/hooks/useAuthSession';
import { sendMiningEndedNotification } from '@/hooks/useNotifications';
// showAdForContext removed - ads handled by PiHeader to avoid double-show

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

interface MiningStatus {
  mining_session_number: number;
  mining_session_started_at: string | null;
  mining_session_ends_at: string | null;
  mining_day_anchor_date: string | null;
  is_mining: boolean;
}

// Cache key for boost multiplier (user-scoped)
const BOOST_CACHE_KEY = 'boost_multiplier';
const SESSION_STATUS_CACHE_KEY = 'mining_session_status';

export const useMiningSession = (onReward?: RewardCallback, onStreakUpdate?: StreakCallback) => {
  const [isMining, setIsMining] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [currentSession, setCurrentSession] = useState<MiningSession | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [liveEarnings, setLiveEarnings] = useState<number>(0);
  
  // Session tracking: 1 or 2
  const [sessionNumber, setSessionNumber] = useState<1 | 2>(1);
  const [isSessionPaused, setIsSessionPaused] = useState(false);
  
  // Base rate: 1.0 EcoPoints per 24h = 0.5 EcoPoints per 12h session
  // = 0.041666666666666667 EcoPoints/hour
  const BASE_DAILY_EcoPoints = 1.0;
  const BASE_HOURLY_RATE = BASE_DAILY_EcoPoints / 24; // 0.041666666666666667
  
  const [baseMiningRate, setBaseMiningRate] = useState<number>(BASE_HOURLY_RATE);
  
  // Initialize boost from user-scoped cache for instant display
  const initialUserId = getCachedUser()?.id ?? null;
  const cachedBoost = getUserCache<number>(initialUserId, BOOST_CACHE_KEY);
  const [boostMultiplier, setBoostMultiplier] = useState<number>(cachedBoost || 1);
  
  const { toast } = useToast();
  const { logTransaction } = useTransactionLogger();
  const hasFetchedBoosts = useRef(false);

  // Calculate effective mining rate with boost
  const miningRate = baseMiningRate * boostMultiplier;

  // Fetch active boosts - DEFERRED, runs only once after initial render
  const fetchActiveBoosts = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const uid = session.user.id;

      const now = new Date().toISOString();
      const { data: boosts } = await supabase
        .from('boosts')
        .select('value, expires_at')
        .eq('user_id', uid)
        .gt('expires_at', now)
        .order('value', { ascending: false })
        .limit(1);

      // Drop if user switched mid-flight
      if (currentUserIdRef.current && currentUserIdRef.current !== uid) return;

      if (boosts && boosts.length > 0) {
        setBoostMultiplier(boosts[0].value);
        setUserCache(uid, BOOST_CACHE_KEY, boosts[0].value, { ttl: 60000 });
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

  // Check if it's a new day and reset session number if needed
  const checkAndResetDayAnchor = useCallback(async (userId: string) => {
    try {
      const { data: status } = await supabase
        .from('user_mining_status')
        .select('mining_session_number, mining_day_anchor_date, is_mining, mining_session_ends_at')
        .eq('user_id', userId)
        .maybeSingle();

      if (!status) return { sessionNumber: 1 as const, needsReset: true };

      const today = new Date().toISOString().split('T')[0];
      const anchorDate = status.mining_day_anchor_date;

      // If no anchor or anchor is from a previous day, reset to session 1
      if (!anchorDate || anchorDate !== today) {
        return { sessionNumber: 1 as const, needsReset: true };
      }

      // Check if session 1 ended and waiting for session 2
      if (status.mining_session_number === 1 && !status.is_mining) {
        const endsAt = status.mining_session_ends_at;
        if (endsAt && new Date(endsAt).getTime() <= Date.now()) {
          setIsSessionPaused(true);
          return { sessionNumber: 2 as const, needsReset: false };
        }
      }

      return { 
        sessionNumber: (status.mining_session_number || 1) as 1 | 2, 
        needsReset: false 
      };
    } catch (error) {
      console.error('Error checking day anchor:', error);
      return { sessionNumber: 1 as const, needsReset: true };
    }
  }, []);

  // Track current user to drop stale async responses on user switch
  const currentUserIdRef = useRef<string | null>(initialUserId);

  // Reset state immediately when the auth user changes (logout / switch)
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextId = session?.user?.id ?? null;
      if (currentUserIdRef.current !== nextId) {
        currentUserIdRef.current = nextId;
        // Wipe per-user mining state so we never display a previous user's session.
        setIsMining(false);
        setCurrentSession(null);
        setSessionToken(null);
        setTimeRemaining(0);
        setLiveEarnings(0);
        setBoostMultiplier(getUserCache<number>(nextId, BOOST_CACHE_KEY) || 1);
        setIsSessionPaused(false);
        setSessionNumber(1);
        hasFetchedBoosts.current = false;
      }
    });
    return () => { sub.subscription.unsubscribe(); };
  }, []);

  // Load existing session on mount — server-only, never trust localStorage
  useEffect(() => {
    let cancelled = false;
    const loadSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const uid = session.user.id;
        currentUserIdRef.current = uid;

        // Always query server — never trust localStorage for session state
        const { data: sessions } = await supabase
          .from('mining_sessions')
          .select('*')
          .eq('user_id', uid)
          .eq('status', 'active')
          .order('started_at', { ascending: false })
          .limit(1);

        // Drop response if user switched mid-flight
        if (cancelled || currentUserIdRef.current !== uid) return;

        if (!sessions || sessions.length === 0) {
          // Check if paused between sessions
          const { data: status } = await supabase
            .from('user_mining_status')
            .select('mining_session_number, is_mining, mining_session_ends_at, mining_day_anchor_date')
            .eq('user_id', uid)
            .maybeSingle();

          if (cancelled || currentUserIdRef.current !== uid) return;

          if (status) {
            const today = new Date().toISOString().split('T')[0];
            const sn = (status.mining_day_anchor_date === today
              ? status.mining_session_number
              : 1) as 1 | 2;
            setSessionNumber(sn);

            if (status.mining_session_ends_at) {
              const ended = new Date(status.mining_session_ends_at).getTime();
              if (ended <= Date.now() && sn === 1 && status.mining_day_anchor_date === today) {
                setIsSessionPaused(true);
              }
            }
          }
          return;
        }

        const activeSession = sessions[0];
        const endsAt = new Date(activeSession.ends_at).getTime();

        if (endsAt > Date.now()) {
          // Valid active session — resume state from DB directly
          setCurrentSession(activeSession);
          setIsMining(true);
          setIsSessionPaused(false);

          // Restore boost multiplier from session row
          setBoostMultiplier(Number(activeSession.boost_multiplier) || 1);

          // Get mining config for rate calculation
          const { data: cfg } = await supabase
            .from('mining_configs')
            .select('base_rate_per_hour, streak_step_pct, streak_cap_pct, seasonal_multiplier')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (cancelled || currentUserIdRef.current !== uid) return;

          if (cfg) {
            const streakMult = 1 + Math.min(
              (activeSession.streak_day || 1) * Number(cfg.streak_step_pct),
              Number(cfg.streak_cap_pct)
            );
            const rate = Number(cfg.base_rate_per_hour) * streakMult *
                         Number(cfg.seasonal_multiplier) *
                         Number(activeSession.boost_multiplier || 1);
            setBaseMiningRate(rate);
          }

          setSessionToken(activeSession.id);

          const { data: status } = await supabase
            .from('user_mining_status')
            .select('mining_session_number, mining_day_anchor_date')
            .eq('user_id', uid)
            .maybeSingle();

          if (cancelled || currentUserIdRef.current !== uid) return;

          if (status) {
            const today = new Date().toISOString().split('T')[0];
            const sn = status.mining_day_anchor_date === today
              ? status.mining_session_number as 1 | 2
              : 1;
            setSessionNumber(sn);
          }
        } else {
          // Session ended while app was gone
          const { data: status } = await supabase
            .from('user_mining_status')
            .select('mining_session_number, mining_day_anchor_date')
            .eq('user_id', uid)
            .maybeSingle();

          if (cancelled || currentUserIdRef.current !== uid) return;

          if (status) {
            const today = new Date().toISOString().split('T')[0];
            if (status.mining_day_anchor_date === today &&
                status.mining_session_number === 1) {
              setIsSessionPaused(true);
              setSessionNumber(2);
            }
          }
        }
      } catch (error) {
        console.error('Error loading session:', error);
      }
    };

    loadSession();
    return () => { cancelled = true; };
  }, []);

  const handleStopMining = useCallback(async () => {
    if (!sessionToken) return;

    try {
      const { data, error: endError } = await supabase.functions.invoke('end_session', {
        body: { session_token: sessionToken },
      });

      if (endError) throw endError;

      const earnedAmount = data?.added_points || 0;
      
      // Log the mining earnings
      if (earnedAmount > 0) {
        await logTransaction(earnedAmount, 'mining', `Completed 12-hour mining session ${sessionNumber}`);
      }
      
      setIsMining(false);
      setCurrentSession(null);
      setSessionToken(null);

      // If this was session 1, pause and wait for user to start session 2
      if (sessionNumber === 1) {
        setIsSessionPaused(true);
        
        // Send push notification for session 1 end
        // Uses exact copy: "Mining paused" / "Session 1 is complete. Tap Continue Mining..."
        sendMiningEndedNotification('session_1_ended').catch(() => {});
        
        toast({
          title: "⏸️ Session 1 Complete!",
          description: `Earned ${earnedAmount.toFixed(6)} EcoPoints. Tap to start Session 2.`,
        });
      } else {
        // Session 2 complete - daily cycle done
        setIsSessionPaused(false);
        
        // Send push notification for daily mining complete
        // Uses exact copy: "Daily mining complete" / "You finished today's mining..."
        sendMiningEndedNotification('daily_complete').catch(() => {});
        
        toast({
          title: "🎉 Daily Earning Complete!",
          description: `Earned ${earnedAmount.toFixed(6)} EcoPoints today. See you tomorrow!`,
        });
      }

      // Trigger reward animation
      if (onReward && earnedAmount > 0) {
        onReward(earnedAmount);
      }

    } catch (error) {
      console.error('Error stopping mining:', error);
      toast({
        title: "Couldn't end session",
        description: "Network issue. Tap stop again to retry.",
        variant: "destructive",
      });
    }
  }, [sessionToken, sessionNumber, toast, onReward, logTransaction]);

  // Store handleStopMining in a ref to avoid dependency issues
  const handleStopMiningRef = useRef(handleStopMining);
  handleStopMiningRef.current = handleStopMining;

  // RAF-based countdown: recomputes from authoritative ends_at on every frame.
  // Prevents drift when WebView is backgrounded (setInterval pauses in background).
  const rafRef = useRef<number | null>(null);
  const lastEarningsUpdateRef = useRef<number>(0);

  useEffect(() => {
    if (!currentSession || !isMining) {
      setTimeRemaining(0);
      setLiveEarnings(0);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const startedAt = new Date(currentSession.started_at).getTime();
    const endsAt = new Date(currentSession.ends_at).getTime();
    const capturedBoost = boostMultiplier;

    const tick = () => {
      const now = Date.now();
      const remaining = Math.max(0, endsAt - now);

      // Computed from server endsAt, not decremented — drift-free
      setTimeRemaining(remaining);

      // Throttle earnings updates to every 5s to limit re-renders
      if (now - lastEarningsUpdateRef.current >= 5000) {
        const elapsedHours = (now - startedAt) / 3600000;
        const earnings = BASE_HOURLY_RATE * elapsedHours * capturedBoost;
        setLiveEarnings(earnings);
        lastEarningsUpdateRef.current = now;
      }

      if (remaining <= 0) {
        handleStopMiningRef.current();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    // Visibility re-sync: when app returns to foreground, restart RAF from current time
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        const remaining = Math.max(0, endsAt - Date.now());
        if (remaining <= 0) {
          handleStopMiningRef.current();
        } else {
          setTimeRemaining(remaining);
          rafRef.current = requestAnimationFrame(tick);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentSession, isMining]);

  const startMining = useCallback(async () => {
    setIsLoading(true);
    try {
      // Use getSession (cached) instead of getUser (network call)
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to start earning",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      const user = session.user;
      const requestUserId = user.id;
      currentUserIdRef.current = requestUserId;

      // Push notification init handled at app level; no per-tap gate needed

      // Note: Interstitial ads are handled by PiHeader before calling startMining().
      // No duplicate ad call here to avoid double-showing ads.

      // Check day anchor and determine which session to start
      const { sessionNumber: targetSession, needsReset } = await checkAndResetDayAnchor(user.id);
      if (currentUserIdRef.current !== requestUserId) { setIsLoading(false); return; }

      // Check for existing active session first
      const { data: existingSessions } = await supabase
        .from('mining_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('started_at', { ascending: false })
        .limit(1);

      if (currentUserIdRef.current !== requestUserId) { setIsLoading(false); return; }

      if (existingSessions && existingSessions.length > 0) {
        const session = existingSessions[0];
        const endsAt = new Date(session.ends_at).getTime();
        const now = new Date().getTime();
        
        // Only resume if session hasn't expired
        if (endsAt > now) {
          setCurrentSession(session);
          setIsMining(true);
          setIsSessionPaused(false);
          toast({
            title: '⚡ Session Resumed',
            description: `Session ${sessionNumber} continuing in the background`,
          });
          setIsLoading(false);
          return;
        }
      }

      // Start new session
      const newSessionNumber = isSessionPaused ? 2 : targetSession;
      setSessionNumber(newSessionNumber as 1 | 2);

      const { data, error: startErr } = await supabase.functions.invoke('start_session', {
        body: {
          device_key: 'web_dashboard',
          fingerprint: navigator.userAgent,
          session_number: newSessionNumber,
        },
      });

      if (startErr) {
        throw new Error(startErr.message || 'Failed to start session');
      }
      if (!data) {
        throw new Error('Failed to start session');
      }

      // If user switched while session was being started, abandon UI updates.
      if (currentUserIdRef.current !== requestUserId) { setIsLoading(false); return; }

      setSessionToken(data.session_token);
      setCurrentSession(data.session);
      setIsMining(true);
      setIsSessionPaused(false);

      setBaseMiningRate(data.effective_rate_per_hour || BASE_HOURLY_RATE);
      fetchActiveBoosts();

      // Update mining status in database
      const today = new Date().toISOString().split('T')[0];
      await supabase.from('user_mining_status').upsert({
        user_id: user.id,
        mining_session_number: newSessionNumber,
        mining_session_started_at: data.session.started_at,
        mining_session_ends_at: data.session.ends_at,
        mining_day_anchor_date: today,
        is_mining: true,
        last_activity_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });

      // Mining end notifications handled by mining-cron-dispatcher edge function
      
      // Check if this is user's first session and they were referred
      if (data.is_first_session) {
        try {
          const { data: userData } = await supabase
            .from('users')
            .select('referred_by')
            .eq('id', user.id)
            .maybeSingle();

          if (userData?.referred_by) {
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
      
      const sessionLabel = newSessionNumber === 1 ? 'Session 1' : 'Session 2';
      toast({
        title: `⚡ ${sessionLabel} Started!`,
        description: `Earning at ${data.effective_rate_per_hour.toFixed(6)} EcoPoints/hour for 12 hours`,
      });
    } catch (error: any) {
      console.error('Error starting mining:', error);
      const message = error?.message || '';

      if (message.includes('409') || message.toLowerCase().includes('already in progress')) {
        toast({
          title: 'Already starting...',
          description: 'Your session is being started. Please wait a moment.',
        });
        return;
      }

      if (message.includes('Failed to send') || message.includes('Edge Function') || message.includes('network')) {
        toast({
          title: "Connection issue",
          description: "Check your internet connection and try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: 'Failed to start earning',
        description: message || 'Unable to start earning',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast, logTransaction, fetchActiveBoosts, checkAndResetDayAnchor, sessionNumber, isSessionPaused]);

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
    sessionNumber,
    isSessionPaused,
    formatTimeRemaining,
    getProgress,
    startMining,
    stopMining: handleStopMining,
    refetchBoost: fetchActiveBoosts,
  };
};
