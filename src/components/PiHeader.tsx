import { MessageCircle, Shield, Users, Zap, Send, Settings, Clock, Play, AlertTriangle, RotateCcw, ChevronRight } from "lucide-react";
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
          icon: <span className="text-base">🔥</span>,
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
  return <div className="relative min-h-screen bg-gradient-to-b from-primary/5 via-background to-background overflow-hidden">
      {/* Top Header Bar */}
      <div className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="text-2xl font-bold text-foreground">
              {earnedSession.toFixed(2)} <span className="text-sm text-muted-foreground">ECO</span>
            </div>
            <div className="text-xs text-muted-foreground">Total Balance</div>
          </div>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Lockup Boost Section */}
      <div className="container mx-auto px-4 py-4">
        <div className="bg-gradient-to-r from-primary/10 to-primary-bright/10 rounded-2xl border border-primary/20 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Current Lockup Boost</div>
              <div className="text-2xl font-bold text-primary">{(streakData.currentStreakDays / 365 * 100).toFixed(2)}%</div>
            </div>
          </div>
          <Button variant="default" size="sm" className="rounded-full">
            Increase
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="container mx-auto px-4 py-8 relative">
        {/* Right Sidebar Icons */}
        <div className="fixed right-4 top-1/3 z-40 flex flex-col gap-4">
          <button className="w-12 h-12 rounded-full bg-background border border-border shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <MessageCircle className="w-5 h-5 text-primary" />
          </button>
          <button className="w-12 h-12 rounded-full bg-background border border-border shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <div className="relative">
              <Shield className="w-5 h-5 text-green-500" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
            </div>
          </button>
          <button className="w-12 h-12 rounded-full bg-background border border-border shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <div className="relative">
              <Users className="w-5 h-5 text-blue-500" />
              <span className="absolute -bottom-1 -right-1 text-[10px] font-bold bg-blue-500 text-white px-1 rounded-full">1/3</span>
            </div>
          </button>
          <button className="w-12 h-12 rounded-full bg-background border border-border shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <div className="flex flex-col items-center">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span className="text-[8px] font-bold text-muted-foreground mt-0.5">{effectiveRate.toFixed(2)}/h</span>
            </div>
          </button>
          <button className="w-12 h-12 rounded-full bg-primary text-primary-foreground border border-primary shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
            <Send className="w-5 h-5" />
          </button>
        </div>

        {/* Main Mining Display */}
        <div className="flex flex-col items-center text-center mb-8">
          {/* Central Mining Button */}
          <button 
            onClick={handleMiningButtonClick} 
            disabled={loading || sessionExpired}
            className={`relative group mb-8 ${sessionActive ? 'animate-pulse' : ''}`}
          >
            <div className="relative w-64 h-64 mx-auto">
              {/* Outer glow ring */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/30 to-primary-bright/30 blur-2xl opacity-75 group-hover:opacity-100 transition-all duration-500"></div>
              
              {/* Main circle */}
              <div className="relative w-full h-full rounded-full bg-gradient-to-br from-primary via-primary-bright to-primary border-4 border-primary/30 shadow-2xl flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform duration-300">
                {/* Rotating rings */}
                {sessionActive && (
                  <>
                    <div className="absolute inset-8 rounded-full border-2 border-white/10 animate-spin" style={{ animationDuration: '10s' }}></div>
                    <div className="absolute inset-16 rounded-full border-2 border-white/20 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }}></div>
                  </>
                )}
                
                {/* Phone/Mining Icon */}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-20 h-20 mb-4 relative">
                    <div className="absolute inset-0 bg-white/20 rounded-2xl backdrop-blur-sm"></div>
                    <div className="absolute inset-2 bg-white/10 rounded-xl flex items-center justify-center">
                      <span className="text-4xl">📱</span>
                    </div>
                    {sessionActive && (
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center animate-pulse">
                        <span className="text-xs">⚡</span>
                      </div>
                    )}
                  </div>
                  <div className="text-white font-bold text-lg">
                    {loading ? 'STARTING...' : sessionActive ? 'MINING' : 'TAP TO MINE'}
                  </div>
                  {sessionActive && (
                    <div className="text-white/80 text-sm mt-2">
                      {hoursRemaining}h {minutesRemaining}m {secondsRemaining}s
                    </div>
                  )}
                </div>
              </div>

              {/* Progress ring for active sessions */}
              {sessionActive && sessionStartedAt && sessionEndsAt && (
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="48" 
                    fill="none" 
                    stroke="rgba(255,255,255,0.9)" 
                    strokeWidth="1.5" 
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 48}`}
                    strokeDashoffset={`${2 * Math.PI * 48 * (1 - (Date.now() - sessionStartedAt.getTime()) / (sessionEndsAt.getTime() - sessionStartedAt.getTime()))}`}
                    className="transition-all duration-1000 ease-linear" 
                  />
                </svg>
              )}
            </div>
          </button>

          {/* Title and Subtitle */}
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Eco App Studio Updates
          </h2>
          <p className="text-muted-foreground text-sm max-w-md">
            Expanding Customization & Ecosystem Integration
          </p>

          {/* Streak Status */}
          <div className="mt-6 flex items-center gap-2 bg-muted/30 rounded-full px-4 py-2 border border-border/50">
            {streakVisuals.icon}
            <span className={`text-sm font-medium ${streakVisuals.color}`}>
              {streakData.currentStreakDays} days countdown • {streakData.streakStatus.replace('_', ' ').toUpperCase()}
            </span>
          </div>

          {/* Session Info */}
          {sessionActive ? (
            <div className="mt-4 bg-background/50 backdrop-blur-sm rounded-2xl border border-border/50 p-4 max-w-md">
              <div className="text-sm text-muted-foreground mb-2">Mining Rate</div>
              <div className="text-3xl font-bold text-primary mb-1">{effectiveRate.toFixed(2)} ECO/hour</div>
              <div className="text-xs text-muted-foreground">
                Session auto-ends after 24 hours
              </div>
            </div>
          ) : (
            <div className="mt-4 text-sm text-muted-foreground max-w-md">
              {streakData.streakStatus === 'dead' 
                ? "Restore your streak to continue mining and countdown to $1,000 seed capital."
                : `${streakData.currentStreakDays} days remaining. Each 24-hour session reduces by 1 day.`
              }
            </div>
          )}
        </div>

        {/* Streak Recovery for Dead Status */}
        {streakData.streakStatus === 'dead' && (
          <div className="max-w-md mx-auto mt-8">
            <Card className="bg-red-500/10 border-red-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-red-500 flex items-center gap-2 text-base">
                  <AlertTriangle className="w-4 h-4" />
                  Streak Restoration Required
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Your streak has expired. Restore to continue your countdown journey.
                </p>
                <Button 
                  onClick={restoreStreak} 
                  disabled={streakLoading} 
                  size="sm" 
                  className="w-full bg-red-500 hover:bg-red-600"
                >
                  <RotateCcw className="w-3 h-3 mr-1" />
                  {streakLoading ? 'Restoring...' : 'Restore Streak'}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Ad Modal */}
      {showAdModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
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
              <div className="flex gap-3">
                <Button onClick={watchAd} disabled={streakLoading} className="flex-1">
                  <Play className="w-4 h-4 mr-2" />
                  {streakLoading ? "Loading Ad..." : "Watch Ad"}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowAdModal(false)} 
                  disabled={streakLoading}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border/50 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-around">
          <button className="flex flex-col items-center gap-1 text-primary">
            <Zap className="w-5 h-5" />
            <span className="text-xs font-medium">Dashboard</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <div className="w-5 h-5 flex items-center justify-center">💰</div>
            <span className="text-xs">Wallet</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <Users className="w-5 h-5" />
            <span className="text-xs">Team</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <Settings className="w-5 h-5" />
            <span className="text-xs">Settings</span>
          </button>
        </div>
      </div>
    </div>;
};
export default PiHeader;