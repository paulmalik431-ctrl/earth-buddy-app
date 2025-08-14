import { Zap, Flame, TrendingUp, Timer, Rocket, Shield, Play, AlertTriangle, RotateCcw, Check } from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";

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
  session: { id: string; started_at: string; ends_at: string; streak_day: number; boost_multiplier: number };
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
  const [streak, setStreak] = useState(0);
  const [coins, setCoins] = useState(0);
  const [showAdModal, setShowAdModal] = useState(false);
  const [adWatched, setAdWatched] = useState(false);
  const [streakDead, setStreakDead] = useState(false);
  const [recoveryUsed, setRecoveryUsed] = useState(0);
  const [maxRecoveries] = useState(3);
  const [lastMiningDate, setLastMiningDate] = useState<Date | null>(null);
  const hbTimerRef = useRef<number | null>(null);
  const uiTimerRef = useRef<number | null>(null);

  useEffect(() => {
    // Get streak data and check for missed sessions
    const savedStreak = localStorage.getItem('miningStreak') || '7';
    const savedCoins = localStorage.getItem('totalCoins') || '1247';
    const savedLastMining = localStorage.getItem('lastMiningDate');
    const savedRecoveryUsed = localStorage.getItem('recoveryUsed') || '0';
    
    setStreak(parseInt(savedStreak));
    setCoins(parseInt(savedCoins));
    setRecoveryUsed(parseInt(savedRecoveryUsed));
    
    if (savedLastMining) {
      const lastDate = new Date(savedLastMining);
      setLastMiningDate(lastDate);
      
      // Check if more than 24 hours have passed
      const hoursSinceLastMining = (Date.now() - lastDate.getTime()) / (1000 * 60 * 60);
      if (hoursSinceLastMining > 24) {
        setStreakDead(true);
      }
    }
  }, []);

  const sessionActive = !!sessionToken && !!sessionEndsAt;
  const secondsLeft = sessionActive && sessionEndsAt ? Math.max(0, Math.floor((sessionEndsAt.getTime() - Date.now()) / 1000)) : 0;
  const progressPct = sessionActive && sessionStartedAt && sessionEndsAt
    ? Math.min(100, ((Date.now() - sessionStartedAt.getTime()) / (sessionEndsAt.getTime() - sessionStartedAt.getTime())) * 100)
    : 0;

  const formatHMS = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const clearTimers = () => {
    if (hbTimerRef.current) clearInterval(hbTimerRef.current);
    if (uiTimerRef.current) clearInterval(uiTimerRef.current);
    hbTimerRef.current = null;
    uiTimerRef.current = null;
  };

  useEffect(() => () => clearTimers(), []);

  const ensureAuth = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      toast({
        title: "Sign in required",
        description: "Please log in to start a mining session.",
      });
      return false;
    }
    return true;
  };

  const showAd = () => {
    setShowAdModal(true);
  };

  const watchAd = () => {
    // Simulate ad watching - in real implementation this would show actual ad
    setTimeout(() => {
      setAdWatched(true);
      setShowAdModal(false);
      toast({ title: "Ad completed!", description: "You can now start mining." });
      
      // Reset streak dead state if ad was watched for mining
      if (streakDead) {
        setStreakDead(false);
      }
      
      // Proceed to start mining
      startMining();
    }, 3000); // Simulate 3 second ad
  };

  const recoverStreak = () => {
    if (recoveryUsed >= maxRecoveries) {
      toast({ 
        title: "Recovery limit reached", 
        description: "You've used all 3 recoveries this month. Streak will reset to 0." 
      });
      
      // Reset streak to 0
      const newStreak = 0;
      setStreak(newStreak);
      setStreakDead(false);
      localStorage.setItem('miningStreak', newStreak.toString());
      localStorage.setItem('lastMiningDate', new Date().toISOString());
      return;
    }

    // Use recovery
    const newRecoveryCount = recoveryUsed + 1;
    setRecoveryUsed(newRecoveryCount);
    setStreakDead(false);
    localStorage.setItem('recoveryUsed', newRecoveryCount.toString());
    localStorage.setItem('lastMiningDate', new Date().toISOString());
    
    toast({ 
      title: "Streak recovered!", 
      description: `Recovery ${newRecoveryCount}/${maxRecoveries} used. Watch ad to start mining.` 
    });
  };

  const startMining = async () => {
    if (!(await ensureAuth())) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke<StartResponse>("start_session", {
        body: {
          device_key: deviceKey,
          fingerprint: navigator.userAgent,
          root_flag: false,
          emulator_flag: false,
        },
      });
      if (error) throw error;
      if (!data) throw new Error("No response from server");

      setSessionToken(data.session_token);
      const ends = new Date(data.session.ends_at);
      const starts = new Date(data.session.started_at);
      setSessionEndsAt(ends);
      setSessionStartedAt(starts);
      setEffectiveRate(data.effective_rate_per_hour);
      setStreak(data.session.streak_day);
      setEarnedSession(0);
      setAdWatched(false); // Reset ad watched state

      // Update last mining date
      const currentDate = new Date();
      setLastMiningDate(currentDate);
      localStorage.setItem('lastMiningDate', currentDate.toISOString());
      localStorage.setItem('miningStreak', data.session.streak_day.toString());

      toast({ title: "Mining started", description: `Rate: ${data.effective_rate_per_hour.toFixed(2)} pts/hr` });

      // UI countdown
      uiTimerRef.current = window.setInterval(() => {
        if (ends.getTime() <= Date.now()) {
          clearTimers();
        }
      }, 1000) as unknown as number;

      // Heartbeat accrual
      const doHeartbeat = async () => {
        if (!sessionToken) return;
        const { data: hb, error: hbErr } = await supabase.functions.invoke<any>("heartbeat", {
          body: { session_token: sessionToken },
        });
        if (hbErr) {
          console.error(hbErr);
          return;
        }
        if (hb?.added_points) {
          setEarnedSession((prev) => prev + Number(hb.added_points));
        }
        if (hb?.status === "ended") {
          toast({ title: "Session ended", description: `You earned ${(hb.earned_points_session ?? 0).toFixed(2)} pts` });
          clearTimers();
        }
      };

      // First tick soon, then every 30s
      setTimeout(doHeartbeat, 1500);
      hbTimerRef.current = window.setInterval(doHeartbeat, 30000) as unknown as number;
    } catch (e: any) {
      toast({ title: "Failed to start", description: e?.message || String(e) });
    } finally {
      setLoading(false);
    }
  };

  const endMining = async () => {
    if (!sessionToken) return;
    try {
      const { data: ended, error } = await supabase.functions.invoke<any>("end_session", {
        body: { session_token: sessionToken },
      });
      if (error) throw error;
      toast({ title: "Session ended", description: `You earned ${(ended?.earned_points_session ?? 0).toFixed(2)} pts` });
    } catch (e: any) {
      toast({ title: "Failed to end", description: e?.message || String(e) });
    } finally {
      clearTimers();
      setSessionToken(null);
      setSessionEndsAt(null);
      setSessionStartedAt(null);
    }
  };

  const handleMiningButtonClick = () => {
    if (sessionActive) {
      endMining();
      return;
    }

    if (streakDead) {
      // Show recovery options
      return;
    }

    if (!adWatched) {
      showAd();
    } else {
      startMining();
    }
  };

  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-background">
      {/* Animated background particles */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-10 left-10 w-2 h-2 bg-primary/30 rounded-full animate-pulse"></div>
        <div className="absolute top-20 right-20 w-1 h-1 bg-primary-bright/40 rounded-full animate-pulse delay-300"></div>
        <div className="absolute bottom-10 left-20 w-3 h-3 bg-primary/20 rounded-full animate-pulse delay-700"></div>
        <div className="absolute bottom-20 right-10 w-1.5 h-1.5 bg-primary-bright/30 rounded-full animate-pulse delay-500"></div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center text-center relative">
        {/* Streak and Stats */}
        <div className="flex items-center gap-6 mb-8">
          <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-full px-4 py-2 border border-border/50 shadow-sm">
            <Flame className="w-4 h-4 text-orange-500" />
            <span className="text-sm font-medium text-foreground">{streak} day streak</span>
          </div>
          <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-full px-4 py-2 border border-border/50 shadow-sm">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium text-foreground">{coins.toLocaleString()} coins</span>
          </div>
        </div>

        {/* Enhanced Mining Button */}
        <button
          onClick={handleMiningButtonClick}
          disabled={loading}
          aria-label={sessionActive ? "End mining" : "Start mining"}
          className="group relative block h-44 w-44 md:h-60 md:w-60 rounded-full bg-gradient-to-br from-primary via-primary-bright to-primary text-primary-foreground shadow-2xl hover:shadow-primary/20 transition-all duration-500 hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed animate-pulse"
        >
          {/* Outer glow ring */}
          <div className="absolute -inset-4 rounded-full bg-gradient-to-br from-primary/30 to-primary-bright/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-lg"></div>
          
          {/* Inner glow effect */}
          <div
            className="absolute inset-2 rounded-full bg-gradient-to-br from-white/20 to-white/5 opacity-0 group-hover:opacity-100 transition-all duration-300"
            aria-hidden="true"
          />
          
          {/* Rotating border */}
          <div className="absolute inset-0 rounded-full border-2 border-white/20 group-hover:border-white/40 transition-colors duration-300"></div>
          
          {/* Main content */}
          <div className="h-full w-full rounded-full flex flex-col items-center justify-center relative z-10 overflow-hidden">
            {/* Energy pulse background */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/2 via-transparent to-white/3 opacity-0 group-hover:opacity-30 transition-opacity duration-1000"></div>
            
            {/* Main icon container */}
            <div className="relative mb-2">
              {/* Icon glow backdrop */}
              <div className="absolute inset-0 bg-white/20 rounded-full blur-xl scale-150 opacity-0 group-hover:opacity-60 transition-all duration-500"></div>
              
              {/* Primary icon */}
              <div className="relative p-3 rounded-full bg-white/10 group-hover:bg-white/20 transition-all duration-300">
                <Zap className="w-6 h-6 md:w-8 md:h-8 group-hover:scale-110 transition-transform duration-300 drop-shadow-lg" />
              </div>
              
              {/* Multiple spark effects */}
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping"></div>
              <div className="absolute -bottom-1 -left-1 w-1.5 h-1.5 bg-blue-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping delay-200"></div>
              <div className="absolute top-1 -left-2 w-1 h-1 bg-green-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping delay-400"></div>
            </div>
            
            {/* Enhanced text content */}
            <div className="text-center space-y-1">
              <span className="block text-lg md:text-xl font-bold tracking-wide text-white drop-shadow-md group-hover:scale-105 transition-transform duration-300">
                Start Mining
              </span>
              <div className="flex items-center gap-1 justify-center">
                <span className="text-xs md:text-sm text-white/90 font-medium">Earn</span>
                <span className="text-xs md:text-sm text-yellow-300 font-bold">EcoCoins</span>
                <div className="w-1 h-1 bg-yellow-300 rounded-full animate-pulse"></div>
              </div>
            </div>
            
            {/* Floating energy particles */}
            <div className="absolute top-8 left-8 w-1 h-1 bg-white/40 rounded-full opacity-0 group-hover:opacity-100 animate-bounce delay-100"></div>
            <div className="absolute bottom-8 right-8 w-1.5 h-1.5 bg-white/30 rounded-full opacity-0 group-hover:opacity-100 animate-bounce delay-300"></div>
            <div className="absolute top-16 right-12 w-0.5 h-0.5 bg-white/50 rounded-full opacity-0 group-hover:opacity-100 animate-bounce delay-500"></div>
          </div>
          
          {/* Ripple effect */}
          <div className="absolute inset-0 rounded-full bg-white/10 scale-0 group-active:scale-100 transition-transform duration-200"></div>
        </button>

        <div className="mt-6 space-y-2">
          <p className="text-base md:text-lg text-muted-foreground font-medium">
            {sessionActive ? "Mining in progress..." : "Tap to mine ecoin and fund verified climate projects"}
          </p>
          <p className="text-xs md:text-sm text-muted-foreground/70">
            Keep your streak alive • Mine daily for bonus rewards
          </p>
        </div>

        {/* Test Mining Controls - Always Visible */}
        <div className="mt-4 w-full max-w-md space-y-3 bg-card/90 backdrop-blur-sm rounded-lg p-4 border border-border/50">
          <div className="text-center">
            <div className="text-sm font-medium text-foreground mb-2">Mining Controls</div>
            <div className="flex gap-2 justify-center">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setStreakDead(!streakDead)}
                className="border-orange-500 text-orange-700 hover:bg-orange-50"
              >
                Toggle Streak Warning
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setShowAdModal(true)}
                className="border-blue-500 text-blue-700 hover:bg-blue-50"
              >
                Show Ad Modal
              </Button>
            </div>
          </div>
        </div>

        {/* Mining Status Display */}
        {sessionActive && (
          <div className="mt-6 w-full max-w-md space-y-3">
            <div className="text-center">
              <div className="text-2xl font-mono tabular-nums text-foreground">
                {formatHMS(secondsLeft)}
              </div>
              <Progress value={progressPct} className="h-2 mt-2" />
              <div className="text-sm text-muted-foreground mt-1">
                Earning ~{effectiveRate.toFixed(2)} pts/hr • {earnedSession.toFixed(2)} pts earned
              </div>
            </div>
            <div className="flex gap-3 justify-center">
              <Button variant="secondary" onClick={() => toast({ title: "Ad boost coming soon" })}>
                <Zap className="w-4 h-4 mr-2" /> Boost
              </Button>
              <Button variant="outline" onClick={() => toast({ title: "Anti-abuse active" })}>
                <Shield className="w-4 h-4 mr-2" /> Protected
              </Button>
            </div>
          </div>
        )}

        {/* Streak Dead Warning */}
        {streakDead && (
          <div className="mt-6 w-full max-w-md">
            <Card className="border-red-500/50 bg-red-50/80 dark:bg-red-950/30 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  <h3 className="text-base font-semibold text-red-700 dark:text-red-400">
                    Streak Broken!
                  </h3>
                </div>
                <p className="text-sm text-red-600 dark:text-red-300 mb-4">
                  You missed your 24-hour window. Choose an option below.
                </p>
                <div className="flex gap-2 text-sm">
                  <Button 
                    onClick={recoverStreak}
                    size="sm"
                    variant="outline"
                    className="border-red-500 text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    disabled={recoveryUsed >= maxRecoveries}
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    Recover ({recoveryUsed}/{maxRecoveries})
                  </Button>
                  <Button 
                    onClick={() => {
                      setStreak(0);
                      setStreakDead(false);
                      localStorage.setItem('miningStreak', '0');
                      localStorage.setItem('lastMiningDate', new Date().toISOString());
                      toast({ title: "Starting fresh", description: "Your streak has been reset to 0." });
                    }}
                    size="sm"
                    variant="ghost"
                    className="text-muted-foreground"
                  >
                    Start Fresh
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Ad Modal */}
        {showAdModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-background/95 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="w-5 h-5" />
                  Watch Ad to Continue
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Watch a short advertisement to start mining and support our platform.
                </p>
                <div className="bg-muted/50 rounded-lg p-8 text-center">
                  <div className="animate-pulse">
                    <div className="text-lg font-medium mb-2">Advertisement</div>
                    <div className="text-sm text-muted-foreground">Loading...</div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button onClick={watchAd} className="flex-1">
                    <Play className="w-4 h-4 mr-2" />
                    Watch Ad (3s)
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowAdModal(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </header>
  );
};

export default PiHeader;
