import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { admobService } from '@/services/admobService';
import { notificationService } from '@/services/notificationService';
import { useTransactionLogger } from '@/hooks/useTransactionLogger';

type RewardCallback = (amount: number) => void;

interface MiningSession {
  id: string;
  started_at: string;
  ends_at: string;
  status: 'active' | 'ended' | 'expired';
  earned_points: number;
  streak_day: number;
}

export const useMiningSession = (onReward?: RewardCallback) => {
  const [isMining, setIsMining] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [currentSession, setCurrentSession] = useState<MiningSession | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [liveEarnings, setLiveEarnings] = useState<number>(0);
  const [baseMiningRate, setBaseMiningRate] = useState<number>(0.011415525);
  const [boostMultiplier, setBoostMultiplier] = useState<number>(1);
  const { toast } = useToast();
  const { logTransaction } = useTransactionLogger();

  // Calculate effective mining rate with boost
  const miningRate = baseMiningRate * boostMultiplier;

  // Fetch active boosts
  const fetchActiveBoosts = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const now = new Date().toISOString();
      const { data: boosts } = await supabase
        .from('boosts')
        .select('*')
        .eq('user_id', user.id)
        .gt('expires_at', now)
        .order('value', { ascending: false })
        .limit(1);

      if (boosts && boosts.length > 0) {
        setBoostMultiplier(boosts[0].value);
      } else {
        setBoostMultiplier(1);
      }
    } catch (error) {
      console.error('Error fetching boosts:', error);
    }
  }, []);

  // Check for boosts periodically - reduced frequency for performance
  useEffect(() => {
    fetchActiveBoosts();
    const interval = setInterval(fetchActiveBoosts, 120000); // Check every 2 minutes
    return () => clearInterval(interval);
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

      // Cancel scheduled notification since mining ended manually
      await notificationService.cancelAllNotifications();

      toast({
        title: "✨ Mining Complete!",
        description: `Earned ${earnedAmount.toFixed(6)} E-coin`,
      });
    } catch (error) {
      console.error('Error stopping mining:', error);
    }
  }, [sessionToken, toast, onReward, logTransaction]);

  // Store handleStopMining in a ref to avoid dependency issues
  const handleStopMiningRef = useRef(handleStopMining);
  handleStopMiningRef.current = handleStopMining;

  // Update countdown timer and live earnings
  useEffect(() => {
    if (!currentSession || !isMining) {
      setTimeRemaining(0);
      setLiveEarnings(0);
      return;
    }

    const updateTimer = () => {
      const now = new Date().getTime();
      const startedAt = new Date(currentSession.started_at).getTime();
      const endsAt = new Date(currentSession.ends_at).getTime();
      const remaining = Math.max(0, endsAt - now);
      
      setTimeRemaining(remaining);

      // Calculate live earnings based on elapsed time
      const elapsedMs = now - startedAt;
      const elapsedHours = elapsedMs / (1000 * 60 * 60);
      const earnings = elapsedHours * miningRate;
      setLiveEarnings(earnings);

      // Auto-stop when timer reaches 0
      if (remaining === 0 && isMining) {
        handleStopMiningRef.current();
      }
    };

    updateTimer();
    // Update every 10 seconds for better performance
    const interval = setInterval(updateTimer, 10000);

    return () => clearInterval(interval);
  }, [currentSession, isMining, miningRate]);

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

      // Show interstitial ad before starting (optional - doesn't block mining)
      try {
        await admobService.showInterstitialAd();
      } catch (adError) {
        console.error('AdMob ad error:', adError);
        // Continue with mining even if ad fails
      }

      const authToken = (await supabase.auth.getSession()).data.session?.access_token;
      
      const response = await fetch(
        'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/start_session',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            device_key: 'web_dashboard',
            fingerprint: navigator.userAgent,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to start session');
      }

      const data = await response.json();
      
      setSessionToken(data.session_token);
      setCurrentSession(data.session);
      setIsMining(true);
      localStorage.setItem('mining_session_token', data.session_token);

      setBaseMiningRate(data.effective_rate_per_hour || 0.011415525);
      // Refresh boosts after starting session
      fetchActiveBoosts();

      // Request notification permissions and schedule end notification
      const hasPermission = await notificationService.requestPermissions();
      if (hasPermission) {
        const sessionLengthMs = data.session_length_hours * 60 * 60 * 1000;
        await notificationService.scheduleMiningEndNotification(sessionLengthMs);
      }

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
            const boostResponse = await fetch(
              'https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/award-referral-boost',
              {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${authToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  inviter_id: userData.referred_by,
                  invitee_id: user.id,
                  action: 'award_boost',
                }),
              }
            );

            const boostData = await boostResponse.json();
            
            if (boostData.success) {
              toast({
                title: "🎉 Referral Bonus!",
                description: `You both earned ${boostData.boost_minutes} min boost time!`,
              });

              // Send push notification to inviter (if they have the app open on their device)
              if (boostData.notify_inviter) {
                // The notification will be sent to the inviter's device
                await notificationService.sendReferralBoostNotification(
                  'Your friend', // We don't expose the invitee name to themselves
                  boostData.boost_minutes
                );
              }
            }
          }
        } catch (refError) {
          console.error('Error processing referral boost:', refError);
        }
      }
      
      toast({
        title: "⚡ Mining Started!",
        description: `Mining at ${data.effective_rate_per_hour.toFixed(6)} E-coin/hour`,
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
