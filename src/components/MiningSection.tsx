import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Timer, Rocket, Zap, Shield, TrendingUp, Play, AlertTriangle, RotateCcw } from "lucide-react";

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

const MiningSection = () => {
  const deviceKey = useDeviceKey();
  const [loading, setLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionEndsAt, setSessionEndsAt] = useState<Date | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<Date | null>(null);
  const [effectiveRate, setEffectiveRate] = useState<number>(0);
  const [earnedSession, setEarnedSession] = useState<number>(0);
  const [streakDay, setStreakDay] = useState<number>(1);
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
    
    setStreakDay(parseInt(savedStreak));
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
      setStreakDay(newStreak);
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
      setStreakDay(data.session.streak_day);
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
    <section id="mining" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6 flex items-center justify-center gap-3">
            <Timer className="w-8 h-8 text-primary" />
            EcoCoin Mining
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Earn EcoCoins by participating in our sustainable mining program. Help fund climate projects while earning rewards.
          </p>
          
          {/* Stats Header */}
          <div className="flex justify-center items-center gap-6 mt-8">
            <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-full px-4 py-2 border border-border/50 shadow-sm">
              <Timer className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Day {streakDay} streak</span>
            </div>
            <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-full px-4 py-2 border border-border/50 shadow-sm">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium text-foreground">{coins.toLocaleString()} coins</span>
            </div>
          </div>
        </div>

        {/* Streak Dead Warning */}
        {streakDead && (
          <div className="max-w-4xl mx-auto mb-6">
            <Card className="border-red-500/50 bg-red-50/50 dark:bg-red-950/20">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                  <h3 className="text-lg font-semibold text-red-700 dark:text-red-400">
                    Streak Broken!
                  </h3>
                </div>
                <p className="text-red-600 dark:text-red-300 mb-4">
                  You missed your 24-hour mining window. Your streak is temporarily dead.
                </p>
                <div className="flex gap-3">
                  <Button 
                    onClick={recoverStreak}
                    variant="outline"
                    className="border-red-500 text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    disabled={recoveryUsed >= maxRecoveries}
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Recover Streak ({recoveryUsed}/{maxRecoveries})
                  </Button>
                  <Button 
                    onClick={() => {
                      setStreakDay(0);
                      setStreakDead(false);
                      localStorage.setItem('miningStreak', '0');
                      localStorage.setItem('lastMiningDate', new Date().toISOString());
                      toast({ title: "Starting fresh", description: "Your streak has been reset to 0." });
                    }}
                    variant="ghost"
                    className="text-muted-foreground"
                  >
                    Start Fresh (Day 0)
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Ad Modal */}
        {showAdModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="w-5 h-5" />
                  Watch Ad to Continue
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Watch a short advertisement to start your mining session and support our platform.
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

        <div className="grid gap-6 md:grid-cols-3 max-w-6xl mx-auto">
          {/* Main Mining Interface */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                Mining Console
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-6 gap-6">
                {/* Enhanced Mining Button */}
                <div className="relative">
                  <button
                    className="group relative block h-44 w-44 md:h-56 md:w-56 rounded-full bg-gradient-to-br from-primary via-primary-bright to-primary text-primary-foreground shadow-2xl hover:shadow-primary/20 transition-all duration-500 hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleMiningButtonClick}
                    disabled={loading}
                    aria-label={sessionActive ? "End mining" : "Start mining"}
                  >
                    {/* Outer glow ring */}
                    <div className="absolute -inset-4 rounded-full bg-gradient-to-br from-primary/30 to-primary-bright/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-lg"></div>
                    
                    {/* Inner glow effect */}
                    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/20 to-transparent opacity-30"></div>
                    
                    {/* Floating particles */}
                    <div className="absolute inset-0 rounded-full overflow-hidden">
                      <div className="absolute top-2 right-3 w-1 h-1 bg-yellow-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping"></div>
                      <div className="absolute bottom-4 left-2 w-1.5 h-1.5 bg-blue-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping delay-100"></div>
                      <div className="absolute -bottom-1 -left-1 w-1.5 h-1.5 bg-blue-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping delay-200"></div>
                      <div className="absolute top-1 -left-2 w-1 h-1 bg-green-300 rounded-full opacity-0 group-hover:opacity-100 animate-ping delay-400"></div>
                    </div>
                    
                    {/* Enhanced text content */}
                    <div className="relative z-10 text-center space-y-1 flex flex-col items-center justify-center h-full">
                      <span className="block text-lg md:text-xl font-bold tracking-wide text-white drop-shadow-md group-hover:scale-105 transition-transform duration-300">
                        {sessionActive ? "End Session" : "Start Mining"}
                      </span>
                      <div className="flex items-center gap-1 justify-center">
                        <span className="text-xs md:text-sm text-white/90 font-medium">Earn</span>
                        <span className="text-xs md:text-sm text-yellow-300 font-bold">EcoCoins</span>
                        <div className="w-1 h-1 bg-yellow-300 rounded-full animate-pulse"></div>
                      </div>
                    </div>
                  </button>
                </div>

                <div className="text-center space-y-2 w-full">
                  <div className="text-3xl font-mono tabular-nums">
                    {sessionActive ? formatHMS(secondsLeft) : "12:00:00"}
                  </div>
                  <Progress value={sessionActive ? progressPct : 0} />
                  <div className="text-sm text-muted-foreground">
                    {sessionActive
                      ? `Earning ~${effectiveRate.toFixed(2)} pts/hr`
                      : "Ready to mine for 12 hours"}
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => toast({ title: "Ad boost coming soon" })}>
                    <Zap className="w-4 h-4 mr-2" /> Boost with Ad
                  </Button>
                  <Button variant="outline" onClick={() => toast({ title: "Anti-abuse active" })}>
                    <Shield className="w-4 h-4 mr-2" /> Protection
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Mining Stats & Tips */}
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Rocket className="w-4 h-4" /> Session Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Status</span>
                  <span className={sessionActive ? "text-green-600" : "text-muted-foreground"}>
                    {sessionActive ? "Active" : "Idle"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Streak</span>
                  <span>Day {streakDay}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Earned (session)</span>
                  <span>{earnedSession.toFixed(2)} pts</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Total Coins</span>
                  <span className="font-medium text-primary">{coins.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Mining Tips</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>💡 Come back when the timer ends to keep your streak and maximize earnings.</p>
                <p>🚀 Longer streaks increase your earning rate automatically.</p>
                <p>⚡ Use ad boosts to temporarily double your mining rate.</p>
                <p>🛡️ Our anti-abuse system ensures fair mining for everyone.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MiningSection;