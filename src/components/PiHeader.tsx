import { Zap, Flame, TrendingUp, Timer, Rocket, Shield, Play, AlertTriangle, RotateCcw, Check } from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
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
        const [streakResult, usdResult] = await Promise.all([
          supabase.functions.invoke('manage-streak', {
            body: {
              action: 'watch_ad',
              userId: DEMO_USER_ID
            }
          }),
          supabase.functions.invoke('process-ad-reward', {
            body: {
              action: 'watch_ad',
              userId: DEMO_USER_ID
            }
          })
        ]);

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
  useEffect(() => {
    // Initialize AdMob
    admobService.initialize().catch(console.error);
    fetchStreakStatus();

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
    };
  }, []);
  const timeRemaining = sessionEndsAt ? Math.max(0, sessionEndsAt.getTime() - Date.now()) : 0;
  const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60));
  const minutesRemaining = Math.floor(timeRemaining % (1000 * 60 * 60) / (1000 * 60));
  const secondsRemaining = Math.floor(timeRemaining % (1000 * 60) / 1000);
  const elapsedHours = sessionStartedAt ? Math.floor((Date.now() - sessionStartedAt.getTime()) / (1000 * 60 * 60)) : 0;
  const streakVisuals = getStreakVisuals();
  return <header className="relative min-h-[50vh] bg-gradient-to-br from-background via-background/95 to-primary/5 flex items-center justify-center overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(120,119,198,0.1),transparent_50%)]" />
      
      <div className="container mx-auto px-4 py-3 flex flex-col items-center text-center relative">
        {/* Streak and Stats */}
        <div className="flex items-center gap-3 mb-3">
          <div className={`flex items-center gap-2 backdrop-blur-sm rounded-full px-3 py-1.5 border shadow-sm ${streakVisuals.bgColor} ${streakVisuals.borderColor} ${streakVisuals.pulse}`}>
            {streakVisuals.icon}
            <span className={`text-sm font-medium ${streakVisuals.color}`}>
              {streakData.currentStreakDays} days to unlock seed capital
            </span>
          </div>
        </div>

        {/* Enhanced Mining Button */}
        <button onClick={handleMiningButtonClick} disabled={loading || sessionExpired} aria-label={sessionActive ? "Mining in progress" : "Start mining"} className={`group relative block h-32 w-32 rounded-full bg-gradient-to-br from-primary via-primary-bright to-primary text-primary-foreground shadow-2xl hover:shadow-primary/20 transition-all duration-500 hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed ${sessionActive ? 'animate-pulse' : ''}`}>

          {/* Outer glow ring */}
          <div className="absolute -inset-2 rounded-full bg-gradient-to-br from-primary/20 to-primary-bright/20 blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-500"></div>
          
          {/* Rotating border */}
          <div className={`absolute inset-0 rounded-full border-2 border-white/20 group-hover:border-white/40 transition-all duration-300 ${loading ? 'animate-spin' : ''}`}>
            {loading && <div className="absolute inset-1 rounded-full border-2 border-t-white/60 border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>}
          </div>
          
          {/* Main content */}
          <div className="h-full w-full rounded-full flex flex-col items-center justify-center relative z-10 overflow-hidden">
            
            {/* Main icon container */}
            <div className="relative mb-1">
              {/* Icon glow backdrop */}
              <div className="absolute inset-0 bg-white/20 rounded-full blur-xl scale-150 opacity-0 group-hover:opacity-60 transition-all duration-500"></div>
              
              {/* Primary icon */}
              <div className="relative p-2 rounded-full bg-white/10 group-hover:bg-white/20 transition-all duration-300">
                {loading ? <div className="w-6 h-6 border-2 border-white/20 border-t-white animate-spin rounded-full"></div> : <span className="text-xl group-hover:scale-110 transition-transform duration-300 drop-shadow-lg animate-pulse group-hover:animate-bounce">🔥</span>}
              </div>
            </div>
            
            {/* Status text */}
            <div className="space-y-2">
              <div className="text-xs font-bold tracking-wide">
                {loading ? 'STARTING...' : sessionActive ? 'MINING' : 'START MINING'}
              </div>
              
              {/* 24-hour countdown - always visible */}
              {sessionActive && !loading ? (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-white">
                    {hoursRemaining}h {minutesRemaining}m
                  </div>
                  <div className="flex items-center justify-center gap-1">
                    <div className={`w-2 h-1 rounded-full transition-colors ${elapsedHours >= 8 ? 'bg-green-400' : 'bg-white/40'}`}></div>
                    <div className={`w-2 h-1 rounded-full transition-colors ${elapsedHours >= 16 ? 'bg-green-400' : 'bg-white/40'}`}></div>
                    <div className={`w-2 h-1 rounded-full transition-colors ${elapsedHours >= 24 ? 'bg-green-400' : 'bg-white/40'}`}></div>
                  </div>
                </div>
              ) : !loading ? (
                <div className="text-xs text-white/70">
                  24h sessions
                </div>
              ) : null}
              
              {loading && <div className="text-xs opacity-90 font-medium animate-pulse">
                  Please wait...
                </div>}
            </div>
          </div>
          
          {/* Animated progress ring for active sessions */}
          {sessionActive && sessionStartedAt && sessionEndsAt && <div className="absolute inset-0 rounded-full">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2" strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 48}`} strokeDashoffset={`${2 * Math.PI * 48 * (1 - (Date.now() - sessionStartedAt.getTime()) / (sessionEndsAt.getTime() - sessionStartedAt.getTime()))}`} className="transition-all duration-1000 ease-linear" />
              </svg>
            </div>}
          
          {/* Session earnings display */}
          {sessionActive && <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-background/90 backdrop-blur-sm rounded-full px-3 py-1 border border-border/50 shadow-lg">
              <div className="text-xs font-medium text-foreground">
                +{earnedSession.toFixed(1)} coins
              </div>
            </div>}
        </button>

        {/* Description */}
        <div className="mt-3 max-w-md text-center">
            <p className="text-muted-foreground text-sm leading-relaxed">
              {sessionActive ? `Mining active: ${effectiveRate.toFixed(1)} coins/hour. Session auto-ends after 24 hours.` : sessionExpired ? "24-hour session completed! Start your next session within 24 hours to avoid +3 day penalty." : streakData.streakStatus === 'dead' ? "Your countdown is paused. Restore to continue the journey to $1,000 seed capital." : `${streakData.currentStreakDays} days remaining. Each 24-hour mining session reduces countdown by 1 day. Miss a session within 24 hours = +3 days penalty.`}
            </p>
        </div>

        {/* Streak Recovery for Dead Status */}
        {streakData.streakStatus === 'dead' && <div className="mt-6 w-full max-w-md space-y-3">
            <Card className="bg-red-500/10 border-red-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-red-500 flex items-center gap-2 text-base">
                  <AlertTriangle className="w-4 h-4" />
                  Streak Dead
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Your streak has expired. Complete successful 24-hour mining sessions to countdown from 365 to 0 days and unlock $1,000 seed capital.
                </p>
                <div className="text-xs text-muted-foreground">
                  • Restoration adds penalty days (caps at 365)
                  • Total restorations: {streakData.totalRestorations}
                  • Missing sessions within 24 hours adds +3 days
                </div>
                <Button onClick={restoreStreak} disabled={streakLoading} size="sm" className="w-full bg-red-500 hover:bg-red-600">
                  <RotateCcw className="w-3 h-3 mr-1" />
                  Restore Streak (adds penalty days)
                </Button>
              </CardContent>
            </Card>
          </div>}

        {/* Ad Modal */}
        {showAdModal && <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-background/95 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="w-5 h-5" />
                  Watch Ad to Continue Mining
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Start your mining session and maintain your streak by watching an advertisement.
                </p>
                <div className="bg-muted/50 rounded-lg p-8 text-center">
                  <div className="animate-pulse">
                    <div className="text-lg font-medium mb-2">Loading Advertisement</div>
                    <div className="text-sm text-muted-foreground">Loading...</div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button onClick={watchAd} disabled={streakLoading} className="flex-1">
                    <Play className="w-4 h-4 mr-2" />
                    {streakLoading ? "Loading Ad..." : "Watch Ad"}
                  </Button>
                  <Button variant="outline" onClick={() => setShowAdModal(false)} disabled={streakLoading}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>}
      </div>
    </header>;
};
export default PiHeader;