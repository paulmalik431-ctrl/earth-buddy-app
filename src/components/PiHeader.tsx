import { Zap, Flame, TrendingUp, Timer, Rocket, Shield, Play, AlertTriangle, RotateCcw, Check, Clock, Settings, MessageCircle, Users, Send, X, Copy, Share2 } from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { admobService } from "@/services/admobService";
interface StreakData {
  currentStreakDays: number;
  streakStatus: 'full' | 'half_full' | 'half_dead' | 'dead';
  lastAdWatchedAt?: string;
  totalRestorations: number;
}
const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";
function useDeviceKey() {
  return useMemo(() => {
    const key = localStorage.getItem("eco_device_id");
    if (key) return key;
    const g = crypto.randomUUID();
    localStorage.setItem("eco_device_id", g);
    return g;
  }, []);
}
type StartResponse = {
  session_token: string;
  session: {
    id: string;
    started_at: string;
    ends_at: string;
    streak_day: number;
    boost_multiplier: number;
  };
  base_rate_per_hour: number;
  effective_multiplier: number;
  effective_rate_per_hour: number;
  session_length_hours: number;
};
const PiHeader = () => {
  const deviceKey = useDeviceKey();
  const [loading, setLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionEndsAt, setSessionEndsAt] = useState<Date | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<Date | null>(null);
  const [effectiveRate, setEffectiveRate] = useState<number>(0);
  const [earnedSession, setEarnedSession] = useState<number>(0);
  const [showAdModal, setShowAdModal] = useState(false);
  const [adWatched, setAdWatched] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const hbTimerRef = useRef<number | null>(null);
  const uiTimerRef = useRef<number | null>(null);

  // Advanced Streak System
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreakDays: 365,
    streakStatus: 'full',
    totalRestorations: 0
  });
  const [streakLoading, setStreakLoading] = useState(false);
  const sessionActive = !!sessionToken;

  // Real Balance from Supabase
  const [realBalance, setRealBalance] = useState<number>(0);
  
  // Modal states
  const [showChatModal, setShowChatModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showBoostModal, setShowBoostModal] = useState(false);

  // Session completion handler
  const handleSessionComplete = async (sessionId: string) => {
    if (!sessionId) return;
    try {
      const {
        data,
        error
      } = await supabase.functions.invoke('manage-streak', {
        body: {
          action: 'complete_session',
          userId: DEMO_USER_ID,
          sessionId: sessionId
        }
      });
      if (error) throw error;
      if (data?.success) {
        setStreakData(prev => ({
          ...prev,
          currentStreakDays: data.streak.currentStreakDays,
          streakStatus: data.streak.streakStatus,
          totalRestorations: data.streak.totalRestorations
        }));
        if (data.message) {
          toast({
            title: "Mining Session Complete!",
            description: data.message,
            duration: 5000
          });
        }
      }
    } catch (error) {
      console.error('Error completing session:', error);
    }
  };

  // Get streak visual properties
  const getStreakVisuals = () => {
    switch (streakData.streakStatus) {
      case 'full':
        return {
          color: 'text-green-500',
          bgColor: 'bg-green-500/20',
          borderColor: 'border-green-500/30',
          icon: <span className="text-base animate-pulse hover:animate-bounce">🔥</span>,
          pulse: 'animate-pulse'
        };
      case 'half_full':
        return {
          color: 'text-yellow-500',
          bgColor: 'bg-yellow-500/20',
          borderColor: 'border-yellow-500/30',
          icon: <span className="text-base">🔥</span>,
          pulse: ''
        };
      case 'half_dead':
        return {
          color: 'text-orange-500',
          bgColor: 'bg-orange-500/20',
          borderColor: 'border-orange-500/30',
          icon: <AlertTriangle className="w-4 h-4 text-orange-500" />,
          pulse: 'animate-pulse'
        };
      case 'dead':
        return {
          color: 'text-red-500',
          bgColor: 'bg-red-500/20',
          borderColor: 'border-red-500/30',
          icon: <AlertTriangle className="w-4 h-4 text-red-500" />,
          pulse: 'animate-pulse'
        };
      default:
        return {
          color: 'text-gray-500',
          bgColor: 'bg-gray-500/20',
          borderColor: 'border-gray-500/30',
          icon: <Flame className="w-4 h-4 text-gray-500" />,
          pulse: ''
        };
    }
  };

  // Fetch streak status
  const fetchStreakStatus = async () => {
    try {
      const {
        data,
        error
      } = await supabase.functions.invoke('manage-streak', {
        body: {
          action: 'get_status',
          userId: DEMO_USER_ID
        }
      });
      if (error) throw error;
      if (data.success && data.streak) {
        setStreakData(data.streak);
      }

      // Also check for penalties
      const penaltyCheck = await supabase.functions.invoke('manage-streak', {
        body: {
          action: 'check_penalty',
          userId: DEMO_USER_ID
        }
      });
      if (!penaltyCheck.error && penaltyCheck.data.success) {
        if (penaltyCheck.data.message && penaltyCheck.data.message.includes('penalty')) {
          toast({
            title: "Penalty Applied",
            description: penaltyCheck.data.message,
            variant: "destructive",
            duration: 8000
          });
          // Refresh streak data after penalty
          if (penaltyCheck.data.streak) {
            setStreakData(penaltyCheck.data.streak);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching streak status:', error);
    }
  };

  // Watch ad
  const watchAd = async () => {
    setStreakLoading(true);
    try {
      // Show AdMob rewarded ad
      const reward = await admobService.showRewardedAd();
      if (reward) {
        // Process both mining streak and USD rewards
        const [streakResult, usdResult] = await Promise.all([supabase.functions.invoke('manage-streak', {
          body: {
            action: 'watch_ad',
            userId: DEMO_USER_ID
          }
        }), supabase.functions.invoke('process-ad-reward', {
          body: {
            action: 'watch_ad',
            userId: DEMO_USER_ID
          }
        })]);
        let successCount = 0;
        let messages: string[] = [];

        // Handle streak reward
        if (!streakResult.error && streakResult.data?.success) {
          setStreakData(streakResult.data.streak);
          messages.push(streakResult.data.message || "Streak updated");
          successCount++;
        }

        // Handle USD reward
        if (!usdResult.error && usdResult.data?.success) {
          messages.push(usdResult.data.message || "Earned $0.01!");
          successCount++;
        }
        if (successCount > 0) {
          setAdWatched(true);
          setShowAdModal(false);
          toast({
            title: "Ad Reward Earned! 🎉",
            description: messages.join(" + "),
            duration: 4000
          });
          // Continue with mining after ad
          await startMining();
        } else {
          toast({
            title: "Partial Success",
            description: "Ad watched but some rewards failed to process",
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "Ad Cancelled",
          description: "Ad was not completed. Try again to earn rewards!",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error watching ad:', error);
      toast({
        title: "Error",
        description: "Failed to show ad or process reward",
        variant: "destructive"
      });
    } finally {
      setStreakLoading(false);
    }
  };

  // Restore streak
  const restoreStreak = async () => {
    setStreakLoading(true);
    try {
      const {
        data,
        error
      } = await supabase.functions.invoke('manage-streak', {
        body: {
          action: 'restore_streak',
          userId: DEMO_USER_ID
        }
      });
      if (error) throw error;
      if (data.success && data.streak) {
        setStreakData(data.streak);
        toast({
          title: "Streak Restored!",
          description: data.message || "Your streak has been restored"
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to restore streak",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error restoring streak:', error);
      toast({
        title: "Error",
        description: "Failed to restore streak",
        variant: "destructive"
      });
    } finally {
      setStreakLoading(false);
    }
  };
  const handleMiningButtonClick = async () => {
    if (sessionActive) {
      await stopMining();
    } else {
      // Check if we need to show ad first
      if (streakData.streakStatus === 'dead') {
        toast({
          title: "Streak Dead",
          description: "You must restore your streak before mining",
          variant: "destructive"
        });
        return;
      }
      if (!adWatched) {
        setShowAdModal(true);
        return;
      }
      await startMining();
    }
  };
  const startMining = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const {
        data,
        error
      } = await supabase.functions.invoke("start_session", {
        body: {
          device_key: deviceKey
        }
      });
      if (error) throw error;
      const resp = data as StartResponse;
      setSessionToken(resp.session_token);
      setSessionStartedAt(new Date(resp.session.started_at));
      setSessionEndsAt(new Date(resp.session.ends_at));
      setEffectiveRate(resp.effective_rate_per_hour);
      localStorage.setItem("session_token", resp.session_token);
      localStorage.setItem("session_ends_at", resp.session.ends_at);
      localStorage.setItem("session_started_at", resp.session.started_at);
      startHeartbeat(resp.session_token);
      startUITimer();
      toast({
        title: "Mining Started!",
        description: `Earning ${resp.effective_rate_per_hour.toFixed(1)} coins/hour`
      });
    } catch (error) {
      console.error("Failed to start mining:", error);
      toast({
        title: "Error",
        description: "Failed to start mining session",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  const stopMining = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const {
        data,
        error
      } = await supabase.functions.invoke("end_session", {
        body: {
          session_token: sessionToken
        }
      });
      if (error) throw error;
      setSessionToken(null);
      setSessionEndsAt(null);
      setSessionStartedAt(null);
      setEffectiveRate(0);
      setEarnedSession(0);
      localStorage.removeItem("session_token");
      localStorage.removeItem("session_ends_at");
      localStorage.removeItem("session_started_at");
      stopHeartbeat();
      stopUITimer();
      toast({
        title: "Mining Stopped",
        description: `You earned ${data.points_earned || 0} coins this session`
      });
    } catch (error) {
      console.error("Failed to stop mining:", error);
      toast({
        title: "Error",
        description: "Failed to stop mining session",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  const startHeartbeat = (token: string) => {
    stopHeartbeat();
    hbTimerRef.current = window.setInterval(async () => {
      try {
        await supabase.functions.invoke("heartbeat", {
          body: {
            session_token: token
          }
        });
      } catch (error) {
        console.error("Heartbeat failed:", error);
      }
    }, 30000);
  };
  const stopHeartbeat = () => {
    if (hbTimerRef.current) {
      clearInterval(hbTimerRef.current);
      hbTimerRef.current = null;
    }
  };
  const startUITimer = () => {
    stopUITimer();
    uiTimerRef.current = window.setInterval(() => {
      const now = Date.now();
      const started = sessionStartedAt?.getTime() || now;
      const endsAt = sessionEndsAt?.getTime() || now;
      const elapsed = (now - started) / (1000 * 60 * 60);

      // Check if 24 hours have passed
      if (now >= endsAt) {
        // Auto-end session after 24 hours
        setSessionExpired(true);
        handleSessionAutoEnd();
        return;
      }
      setEarnedSession(elapsed * effectiveRate);
    }, 1000);
  };
  const stopUITimer = () => {
    if (uiTimerRef.current) {
      clearInterval(uiTimerRef.current);
      uiTimerRef.current = null;
    }
  };

  // Handle automatic session end after 12 hours
  const handleSessionAutoEnd = async () => {
    if (!sessionToken) return;
    try {
      const {
        data,
        error
      } = await supabase.functions.invoke("end_session", {
        body: {
          session_token: sessionToken
        }
      });
      if (error) throw error;

      // Complete the session for streak progression
      if (sessionStartedAt) {
        await handleSessionComplete(data.session_id || '');
      }
      setSessionToken(null);
      setSessionEndsAt(null);
      setSessionStartedAt(null);
      setEffectiveRate(0);
      setEarnedSession(0);
      setSessionExpired(false);
      localStorage.removeItem("session_token");
      localStorage.removeItem("session_ends_at");
      localStorage.removeItem("session_started_at");
      stopHeartbeat();
      stopUITimer();
      toast({
        title: "🎯 24-Hour Session Complete!",
        description: `You earned ${data.points_earned || 0} coins. Start your next session within 24 hours to avoid penalties!`,
        duration: 8000
      });
    } catch (error) {
      console.error("Failed to auto-end session:", error);
      setSessionExpired(false);
    }
  };
  // Fetch real balance from Supabase
  const fetchRealBalance = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('eco_balances')
        .select('balance_points')
        .eq('user_id', user.id)
        .single();

      if (!error && data) {
        setRealBalance(data.balance_points);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  useEffect(() => {
    // Initialize AdMob
    admobService.initialize().catch(console.error);
    fetchStreakStatus();
    fetchRealBalance();

    // Set up real-time balance updates
    const channel = supabase
      .channel('eco-balance-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'eco_balances'
        },
        (payload) => {
          setRealBalance(payload.new.balance_points);
        }
      )
      .subscribe();

    // Check for existing session
    const storedToken = localStorage.getItem("session_token");
    const storedEndsAt = localStorage.getItem("session_ends_at");
    const storedStartedAt = localStorage.getItem("session_started_at");
    if (storedToken && storedEndsAt && storedStartedAt) {
      const endsAt = new Date(storedEndsAt);
      const startedAt = new Date(storedStartedAt);
      if (endsAt > new Date()) {
        setSessionToken(storedToken);
        setSessionEndsAt(endsAt);
        setSessionStartedAt(startedAt);
        startHeartbeat(storedToken);
        startUITimer();
      } else {
        localStorage.removeItem("session_token");
        localStorage.removeItem("session_ends_at");
        localStorage.removeItem("session_started_at");
      }
    }

    return () => {
      stopHeartbeat();
      stopUITimer();
      supabase.removeChannel(channel);
    };
  }, []);
  const timeRemaining = sessionEndsAt ? Math.max(0, sessionEndsAt.getTime() - Date.now()) : 0;
  const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60));
  const minutesRemaining = Math.floor(timeRemaining % (1000 * 60 * 60) / (1000 * 60));
  const secondsRemaining = Math.floor(timeRemaining % (1000 * 60) / 1000);
  const elapsedHours = sessionStartedAt ? Math.floor((Date.now() - sessionStartedAt.getTime()) / (1000 * 60 * 60)) : 0;
  const streakVisuals = getStreakVisuals();

  // Get current time
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  // Referral link
  const referralLink = `https://ecoapp.com/invite/${DEMO_USER_ID}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    toast({ title: "Copied!", description: "Referral link copied to clipboard" });
  };

  const handleShareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Eco App',
          text: 'Start mining ECO tokens with me!',
          url: referralLink
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      handleCopyLink();
    }
  };

  return <div className="relative min-h-screen bg-gradient-to-b from-primary/5 via-background to-background flex flex-col pb-20">
      {/* Fixed Floating Action Buttons - Right Side */}
      <div className="fixed right-4 top-1/2 -translate-y-1/2 flex flex-col gap-3 z-50">
        <Button 
          onClick={() => setShowChatModal(true)}
          variant="outline" 
          size="icon" 
          className="rounded-full h-14 w-14 bg-background/95 backdrop-blur-sm shadow-lg hover:shadow-xl hover:scale-110 transition-all border-2 border-primary/20"
        >
          <MessageCircle className="w-6 h-6 text-primary" />
        </Button>
        <Button 
          onClick={() => setShowSecurityModal(true)}
          variant="outline" 
          size="icon" 
          className="rounded-full h-14 w-14 bg-background/95 backdrop-blur-sm shadow-lg hover:shadow-xl hover:scale-110 transition-all border-2 border-primary/20"
        >
          <Shield className="w-6 h-6 text-primary" />
        </Button>
        <Button 
          onClick={() => setShowTeamModal(true)}
          variant="outline" 
          size="icon" 
          className="rounded-full h-14 w-14 bg-background/95 backdrop-blur-sm shadow-lg hover:shadow-xl hover:scale-110 transition-all border-2 border-primary/20 relative"
        >
          <Users className="w-6 h-6 text-primary" />
          <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-bold shadow-md">
            1/3
          </span>
        </Button>
        <div className="relative group">
          <Button 
            variant="outline" 
            size="icon" 
            className="rounded-full h-14 w-14 bg-background/95 backdrop-blur-sm shadow-lg hover:shadow-xl hover:scale-110 transition-all border-2 border-primary/20"
          >
            <Zap className="w-6 h-6 text-primary animate-pulse" />
          </Button>
          <div className="absolute right-full mr-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-foreground text-background text-xs px-2 py-1 rounded whitespace-nowrap shadow-lg">
            {effectiveRate.toFixed(2)} ECO/h
          </div>
        </div>
        <Button 
          onClick={() => setShowInviteModal(true)}
          variant="outline" 
          size="icon" 
          className="rounded-full h-14 w-14 bg-background/95 backdrop-blur-sm shadow-lg hover:shadow-xl hover:scale-110 transition-all border-2 border-primary/20"
        >
          <Send className="w-6 h-6 text-primary" />
        </Button>
      </div>

      {/* Top Header Bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-background/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-mono text-foreground">{currentTime}</span>
        </div>
        
        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
            {realBalance.toFixed(5)} ECO
          </span>
          <span className="text-xs text-muted-foreground">Total Balance</span>
        </div>
        
        <Button variant="ghost" size="sm" className="h-9 w-9 p-0 hover:bg-primary/10">
          <Settings className="w-5 h-5 text-primary" />
        </Button>
      </header>

      {/* Lockup Boost Section */}
      <div className="mx-6 mt-4 p-4 bg-gradient-to-r from-primary/20 via-primary/10 to-primary-bright/20 rounded-xl border-2 border-primary/40 flex items-center justify-between shadow-lg hover:shadow-xl transition-shadow">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-full ${streakVisuals.bgColor} border-2 ${streakVisuals.borderColor}`}>
            {streakVisuals.icon}
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Current Lockup Boost</p>
            <p className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
              {(streakData.currentStreakDays / 365 * 100).toFixed(2)}%
            </p>
          </div>
        </div>
        <Button 
          onClick={() => setShowBoostModal(true)} 
          className="bg-gradient-to-r from-primary to-primary-bright hover:from-primary/90 hover:to-primary-bright/90 shadow-md hover:shadow-lg transition-all"
        >
          Increase
        </Button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex items-center justify-center px-6 py-8 relative">

        {/* Central Mining Display */}
        <div className="flex flex-col items-center gap-6 max-w-md">
          {/* Mining Button/Animation */}
          <div className="relative">
            <div className="absolute inset-0 bg-primary/30 rounded-full blur-3xl animate-pulse" />
            <div className={`absolute inset-0 rounded-full ${sessionActive ? 'animate-pulse shadow-[0_0_60px_rgba(16,185,129,0.6)]' : 'shadow-[0_0_40px_rgba(5,150,105,0.4)]'}`} />
            
            <Button 
              onClick={handleMiningButtonClick} 
              disabled={loading || streakLoading} 
              className={`relative h-56 w-56 rounded-full text-lg font-bold transition-all duration-300 shadow-2xl ${
                sessionActive 
                  ? 'bg-gradient-to-br from-green-500 via-emerald-600 to-green-700 hover:from-green-600 hover:via-emerald-700 hover:to-green-800 hover:scale-105' 
                  : 'bg-gradient-to-br from-primary via-primary-bright to-primary hover:from-primary/90 hover:via-primary-bright/90 hover:to-primary/90 hover:scale-105'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                {sessionActive ? <>
                    <Zap className="w-16 h-16 animate-pulse drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
                    <span className="text-xl">Mining...</span>
                    <span className="text-base font-normal opacity-90">{effectiveRate.toFixed(1)} ECO/h</span>
                  </> : <>
                    <Play className="w-16 h-16 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
                    <span className="text-xl">Start Mining</span>
                  </>}
              </div>
            </Button>

            {/* Progress Ring */}
            {sessionActive && <div className="absolute inset-0 -m-6">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="3" className="text-primary/30" />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="45" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="3" 
                    strokeDasharray={`${(1 - timeRemaining / (24 * 60 * 60 * 1000)) * 283} 283`} 
                    className="text-primary-bright transition-all duration-1000 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" 
                    strokeLinecap="round"
                  />
                </svg>
              </div>}
          </div>

          {/* Mining Status */}
          {sessionActive && <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Timer className="w-4 h-4 text-muted-foreground" />
                <span className="text-lg font-mono font-bold">
                  {hoursRemaining.toString().padStart(2, '0')}:
                  {minutesRemaining.toString().padStart(2, '0')}:
                  {secondsRemaining.toString().padStart(2, '0')}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">Time Remaining</p>
              <div className="flex items-center gap-2 justify-center">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium">
                  Session Earned: {earnedSession.toFixed(5)} ECO
                </span>
              </div>
            </div>}

          {/* Streak Info */}
          <Card className={`w-full ${streakVisuals.borderColor} border-2`}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Flame className="w-4 h-4" />
                Mining Streak
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">Current Streak</span>
                <span className={`text-lg font-bold ${streakVisuals.color}`}>
                  {streakData.currentStreakDays} days
                </span>
              </div>
              <Progress value={streakData.currentStreakDays / 365 * 100} className="h-2" />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Status: {streakData.streakStatus.replace('_', ' ')}</span>
                <span>{streakData.totalRestorations} restores</span>
              </div>
              {streakData.streakStatus === 'dead' && <Button onClick={restoreStreak} disabled={streakLoading} className="w-full" variant="destructive">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Restore Streak
                </Button>}
            </CardContent>
          </Card>

          {/* Eco App Studio Updates */}
          <div className="text-center space-y-2 mt-4">
            <h3 className="text-lg font-bold text-foreground">Eco App Studio Updates</h3>
            <p className="text-sm text-muted-foreground">
              Expanding Customization & Ecosystem Integration
            </p>
          </div>
        </div>
      </div>

      {/* Footer Navigation */}
      <footer className="fixed bottom-0 left-0 right-0 border-t border-border/50 bg-background/95 backdrop-blur-md shadow-lg z-40">
        <nav className="flex items-center justify-around py-3 px-6 max-w-2xl mx-auto">
          <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-2 hover:bg-primary/10 transition-colors">
            <Rocket className="w-6 h-6 text-primary" />
            <span className="text-xs font-medium">Dashboard</span>
          </Button>
          <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-2 hover:bg-primary/10 transition-colors">
            <Zap className="w-6 h-6 text-primary" />
            <span className="text-xs font-medium">Wallet</span>
          </Button>
          <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-2 hover:bg-primary/10 transition-colors">
            <Users className="w-6 h-6 text-primary" />
            <span className="text-xs font-medium">Team</span>
          </Button>
          <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-2 hover:bg-primary/10 transition-colors">
            <Settings className="w-6 h-6 text-primary" />
            <span className="text-xs font-medium">Settings</span>
          </Button>
        </nav>
      </footer>

      {/* Ad Modal */}
      {showAdModal && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Watch Ad to Start Mining</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Watch a short ad to unlock your mining session and earn rewards!
              </p>
              <div className="flex gap-3">
                <Button onClick={watchAd} disabled={streakLoading} className="flex-1">
                  <Play className="w-4 h-4 mr-2" />
                  Watch Ad
                </Button>
                <Button onClick={() => setShowAdModal(false)} variant="outline">
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>}

      {/* Chat Modal */}
      <Dialog open={showChatModal} onOpenChange={setShowChatModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              Community Chat
            </DialogTitle>
            <DialogDescription>
              Connect with other Eco App miners and get support
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Button className="w-full" onClick={() => window.open('https://discord.gg/ecoapp', '_blank')}>
              Join Discord Community
            </Button>
            <Button variant="outline" className="w-full" onClick={() => window.open('https://t.me/ecoapp', '_blank')}>
              Join Telegram Group
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Security Modal */}
      <Dialog open={showSecurityModal} onOpenChange={setShowSecurityModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Security Status
            </DialogTitle>
            <DialogDescription>
              Your account security and verification level
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Email Verified</span>
                <Check className="w-5 h-5 text-green-500" />
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">2FA Enabled</span>
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">KYC Status</span>
                <span className="text-xs text-muted-foreground">Pending</span>
              </div>
            </Card>
            <p className="text-xs text-muted-foreground">
              Complete verification to increase your mining rate and unlock withdrawals
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Team Modal */}
      <Dialog open={showTeamModal} onOpenChange={setShowTeamModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Your Team (1/3)
            </DialogTitle>
            <DialogDescription>
              Invite friends to boost your mining rate
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Card className="p-4">
              <h4 className="font-semibold mb-2">Team Members</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                    <span className="text-xs font-bold">JD</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">John Doe</p>
                    <p className="text-xs text-muted-foreground">Mining: 24.5 ECO/day</p>
                  </div>
                </div>
              </div>
            </Card>
            <p className="text-xs text-muted-foreground">
              Invite 2 more friends to unlock Team Bonus: +15% mining rate
            </p>
            <Button className="w-full" onClick={() => {
              setShowTeamModal(false);
              setShowInviteModal(true);
            }}>
              Invite Friends
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invite Modal */}
      <Dialog open={showInviteModal} onOpenChange={setShowInviteModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="w-5 h-5 text-primary" />
              Invite Friends
            </DialogTitle>
            <DialogDescription>
              Share your referral link and earn bonus rewards
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
              <p className="text-xs text-muted-foreground mb-2">Your Referral Link</p>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={referralLink} 
                  readOnly 
                  className="flex-1 text-sm bg-background border border-border rounded px-3 py-2"
                />
                <Button size="sm" onClick={handleCopyLink}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={handleShareLink}>
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button onClick={handleCopyLink}>
                <Copy className="w-4 h-4 mr-2" />
                Copy Link
              </Button>
            </div>
            <Card className="p-4 bg-gradient-to-r from-primary/10 to-primary-bright/10">
              <h4 className="font-semibold text-sm mb-1">Referral Rewards</h4>
              <p className="text-xs text-muted-foreground">
                • You get 10% of your referral's mining<br/>
                • They get 5% bonus mining rate<br/>
                • Lifetime earnings, no limits!
              </p>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* Boost Modal */}
      <Dialog open={showBoostModal} onOpenChange={setShowBoostModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Rocket className="w-5 h-5 text-primary" />
              Increase Lockup Boost
            </DialogTitle>
            <DialogDescription>
              Lock more ECO tokens to increase your mining multiplier
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm">Current Boost</span>
                <span className="text-xl font-bold text-primary">
                  {(streakData.currentStreakDays / 365 * 100).toFixed(2)}%
                </span>
              </div>
              <Progress value={streakData.currentStreakDays / 365 * 100} className="h-3" />
            </Card>
            
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Boost Options</h4>
              <Button variant="outline" className="w-full justify-between">
                <span>Lock 100 ECO (30 days)</span>
                <span className="text-primary font-bold">+5%</span>
              </Button>
              <Button variant="outline" className="w-full justify-between">
                <span>Lock 500 ECO (90 days)</span>
                <span className="text-primary font-bold">+15%</span>
              </Button>
              <Button variant="outline" className="w-full justify-between">
                <span>Lock 1000 ECO (180 days)</span>
                <span className="text-primary font-bold">+30%</span>
              </Button>
            </div>

            {streakData.streakStatus === 'dead' && (
              <Button 
                onClick={() => {
                  restoreStreak();
                  setShowBoostModal(false);
                }} 
                disabled={streakLoading} 
                className="w-full bg-gradient-to-r from-primary to-primary-bright"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Restore Streak First
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>;
};
export default PiHeader;