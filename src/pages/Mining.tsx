import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Timer, Rocket, Zap, Shield } from "lucide-react";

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

const Mining = () => {
  const deviceKey = useDeviceKey();
  const [loading, setLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionEndsAt, setSessionEndsAt] = useState<Date | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<Date | null>(null);
  const [effectiveRate, setEffectiveRate] = useState<number>(0);
  const [earnedSession, setEarnedSession] = useState<number>(0);
  const [streakDay, setStreakDay] = useState<number>(1);
  const hbTimerRef = useRef<number | null>(null);
  const uiTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.title = "Eco App – Mining";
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

  return (
    <main className="min-h-screen bg-background">
      <section className="container mx-auto px-4 py-6">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Timer className="w-5 h-5" /> Mining
          </h1>
        </header>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Tap to Start</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-6 gap-6">
                <button
                  className="rounded-full w-48 h-48 md:w-56 md:h-56 border border-primary/30 shadow-[0_10px_30px_-10px_hsl(var(--primary)/0.4)] bg-gradient-to-br from-primary/20 to-primary/10 text-foreground hover:from-primary/30 hover:to-primary/20 transition-all"
                  onClick={sessionActive ? endMining : startMining}
                  disabled={loading}
                  aria-label={sessionActive ? "End mining" : "Start mining"}
                >
                  <span className="text-xl font-semibold">
                    {sessionActive ? "End Session" : "Tap to Start"}
                  </span>
                </button>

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

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Rocket className="w-4 h-4" /> Session</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm"><span>Status</span><span>{sessionActive ? "Active" : "Idle"}</span></div>
                <div className="flex justify-between text-sm"><span>Streak</span><span>Day {streakDay}</span></div>
                <div className="flex justify-between text-sm"><span>Earned (session)</span><span>{earnedSession.toFixed(2)} pts</span></div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tips</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>Come back when the timer ends to keep your streak and maximize earnings.</p>
                <p>Eco App Plus removes ads and boosts your rate.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Mining;
