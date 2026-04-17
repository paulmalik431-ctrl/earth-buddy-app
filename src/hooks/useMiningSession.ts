import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { notificationService } from '@/services/notificationService';
import { pushService } from '@/services/pushService';
import { useTransactionLogger } from '@/hooks/useTransactionLogger';
import { getCache, setCache, CACHE_KEYS } from '@/lib/cache';
import { sendMiningEndedNotification } from '@/hooks/useNotifications';
// showAdForContext removed - ads handled by PiHeader to avoid double-show
import { isPushInitializedAfterOnboarding } from '@/hooks/useOneSignal';
import { initializeOneSignal, setExternalUserId, isInWrapperApp } from '@/services/oneSignalCore';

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

// Cache key for boost multiplier
const BOOST_CACHE_KEY = 'user_boost_multiplier';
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
  
  // Base rate: 1.0 ECOIN per 24h = 0.5 ECOIN per 12h session
  // = 0.041666666666666667 ECOIN/hour
  const BASE_DAILY_ECOIN = 1.0;
  const BASE_HOURLY_RATE = BASE_DAILY_ECOIN / 24; // 0.041666666666666667
  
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
      // Use getSession (cached) instead of getUser (network call)
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const now = new Date().toISOString();
      const { data: boosts } = await supabase
        .from('boosts')
        .select('value, expires_at')
        .eq('user_id', session.user.id)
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

  // Load existing session on mount — server-only, never trust localStorage
  useEffect(() => {
    const loadSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const uid = session.user.id;

        // Always query server — never trust localStorage for session state
        const { data: sessions } = await supabase
          .from('mining_sessions')
          .select('*')
          .eq('user_id', uid)
          .eq('status', 'active')
          .order('started_at', { ascending: false })
          .limit(1);

        if (!sessions || sessions.length === 0) {
          // Check if paused between sessions
          const { data: status } = await supabase
            .from('user_mining_status')
            .select('mining_session_number, is_mining, mining_session_ends_at, mining_day_anchor_date')
            .eq('user_id', uid)
            .maybeSingle();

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
          // Do NOT call start_session — that would create a new session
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

          // Use session ID as resume key (no duplicate session creation)
          setSessionToken(activeSession.id);

          // Restore session number
          const { data: status } = await supabase
            .from('user_mining_status')
            .select('mining_session_number, mining_day_anchor_date')
            .eq('user_id', uid)
            .maybeSingle();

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
  }, []);

  const fetchWithRetry = async (url: string, options: RequestInit, retries = 3): Promise<Response> => {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await fetch(url, options);
        if (res.ok || res.status === 404) return res; // 404 = already ended, that's OK
        if (i < retries - 1) await new Promise(r => setTimeout(r, 1000 * (i + 1)));
      } catch (e) {
        if (i === retries - 1) throw e;
        await new Promise(r => setTimeout(r, 1000 * (i + 1)));
      }
    }
    throw new Error('All retries exhausted');
  };

  const handleStopMining = useCallback(async () => {
    if (!sessionToken) return;

    try {
      const authToken = (await supabase.auth.getSession()).data.session?.access_token;
      
      const response = await fetchWithRetry(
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
        sendMiningEndedNotification('session_1_ended').catch(e => {
          console.log('[useMiningSession] Session 1 end push failed:', e);
        });
        
        toast({
          title: "⏸️ Session 1 Complete!",
          description: `Earned ${earnedAmount.toFixed(6)} ECOIN. Tap to start Session 2.`,
        });
      } else {
        // Session 2 complete - daily cycle done
        setIsSessionPaused(false);
        
        // Send push notification for daily mining complete
        // Uses exact copy: "Daily mining complete" / "You finished today's mining..."
        sendMiningEndedNotification('daily_complete').catch(e => {
          console.log('[useMiningSession] Daily complete push failed:', e);
        });
        
        toast({
          title: "🎉 Daily Mining Complete!",
          description: `Earned ${earnedAmount.toFixed(6)} ECOIN today. See you tomorrow!`,
        });
      }

      // Trigger reward animation
      if (onReward && earnedAmount > 0) {
        onReward(earnedAmount);
      }

      // Cancel scheduled mining notifications
      await notificationService.cancelAllNotifications();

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
          description: "Please sign in to start mining",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      const user = session.user;

      // Initialize push notifications on first mining tap if not already done
      // Per spec: trigger permission prompt after onboarding OR on first Start Mining tap
      if (isInWrapperApp() && !isPushInitializedAfterOnboarding()) {
        console.log('[useMiningSession] First mining tap - initializing push notifications...');
        try {
          const pushSuccess = await initializeOneSignal();
          if (pushSuccess) {
            // Set external user ID = Supabase user ID for targeting
            setExternalUserId(user.id);
            localStorage.setItem('push_initialized_after_onboarding', 'true');
          }
        } catch (e) {
          console.log('[useMiningSession] Push init failed (non-blocking):', e);
        }
      }

      // Note: Interstitial ads are handled by PiHeader before calling startMining().
      // No duplicate ad call here to avoid double-showing ads.

      // Check day anchor and determine which session to start
      const { sessionNumber: targetSession, needsReset } = await checkAndResetDayAnchor(user.id);
      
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

      // Schedule SERVER-SIDE push notification for when mining ends
      const sessionEndTime = new Date(data.session.ends_at);
      pushService.scheduleMiningEndReminder(sessionEndTime).catch(e => {
        console.log('[useMiningSession] Server push schedule failed, using local fallback');
      });
      
      // Also schedule local notification as fallback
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
        description: `Mining at ${data.effective_rate_per_hour.toFixed(6)} ECOIN/hour for 12 hours`,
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

      toast({
        title: 'Failed to start mining',
        description: message || 'Unable to start mining',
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
  };
};
