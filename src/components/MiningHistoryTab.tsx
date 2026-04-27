import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, Award, Zap, Calendar, Footprints, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type RechartsModule = typeof import("recharts");

interface MiningSession {
  id: string;
  started_at: string;
  finished_at: string | null;
  earned_points: number;
  streak_day: number;
  status: string;
}

interface ChartData {
  date: string;
  ecoin: number;
  day: number;
}

interface GreenAction {
  id: string;
  date: string;
  action_type: string;
  value: number;
  ecoin_awarded: number;
  verified: boolean;
}

export const MiningHistoryTab = () => {
  const [sessions, setSessions] = useState<MiningSession[]>([]);
  const [greenActions, setGreenActions] = useState<GreenAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [Recharts, setRecharts] = useState<RechartsModule | null>(null);

  useEffect(() => {
    fetchMiningHistory();
    import("recharts").then((m) => setRecharts(m)).catch(() => {});
  }, []);

  const fetchMiningHistory = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      const [sessionsRes, greenRes] = await Promise.all([
        supabase
          .from('mining_sessions')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'ended')
          .order('started_at', { ascending: false })
          .limit(7),
        supabase
          .from('daily_green_actions' as any)
          .select('*')
          .eq('user_id', user.id)
          .eq('action_type', 'steps')
          .order('date', { ascending: false })
          .limit(7),
      ]);

      if (!sessionsRes.error) setSessions(sessionsRes.data || []);
      if (!greenRes.error) setGreenActions((greenRes.data as any) || []);
    } catch (error) {
      console.error('Error fetching mining history:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartData: ChartData[] = sessions
    .slice()
    .reverse()
    .map((session) => ({
      date: new Date(session.started_at).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      }),
      ecoin: Number(session.earned_points) || 0,
      day: session.streak_day,
    }));

  const totalEarned = sessions.reduce((sum, s) => sum + Number(s.earned_points || 0), 0);
  const avgDaily = sessions.length > 0 ? totalEarned / sessions.length : 0;
  const longestStreak = Math.max(...sessions.map(s => s.streak_day), 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-md">
          <p className="text-sm font-semibold text-foreground">{payload[0].payload.date}</p>
          <p className="text-xs text-muted-foreground">Day {payload[0].payload.day}</p>
          <p className="text-sm font-bold text-primary mt-1">
            Earned: {payload[0].value.toFixed(6)} E-coins
          </p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4 animate-spin" />
        <p className="text-sm text-muted-foreground">Loading earning history...</p>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="py-12 text-center space-y-4">
        <Calendar className="w-16 h-16 mx-auto text-muted-foreground opacity-50" />
        <div>
          <p className="text-lg font-semibold text-foreground mb-2">No Earning History Yet</p>
          <p className="text-sm text-muted-foreground">
            Complete your first earning session to see your history here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground mb-1">
          Earning History (Last 7 Sessions)
        </h3>
        <p className="text-sm text-muted-foreground">
          Track your earnings and streak progress over time
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-primary/10 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Total Earned</span>
            </div>
            <div className="text-lg font-bold text-primary">
              {totalEarned.toFixed(6)} E-coins
            </div>
          </CardContent>
        </Card>

        <Card className="bg-primary/10 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Avg Daily</span>
            </div>
            <div className="text-lg font-bold text-primary">
              {avgDaily.toFixed(6)} E-coins
            </div>
          </CardContent>
        </Card>

        <Card className="bg-primary/10 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Longest Streak</span>
            </div>
            <div className="text-lg font-bold text-primary">
              Day {longestStreak}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-primary/10 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Sessions</span>
            </div>
            <div className="text-lg font-bold text-primary">
              {sessions.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Line Chart */}
      <div className="bg-muted/20 rounded-xl p-4 border border-border">
        <h4 className="text-sm font-semibold text-foreground mb-4">Earnings Trend</h4>
        {Recharts ? (
          <Recharts.ResponsiveContainer width="100%" height={200}>
            <Recharts.LineChart data={chartData}>
              <defs>
                <linearGradient id="colorEco" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <Recharts.CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--border))"
                opacity={0.5}
              />
              <Recharts.XAxis
                dataKey="date"
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
              />
              <Recharts.YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
                tickFormatter={(value: number) => value.toFixed(3)}
              />
              <Recharts.Tooltip content={<CustomTooltip />} />
              <Recharts.Line
                type="monotone"
                dataKey="ecoin"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
                fill="url(#colorEco)"
              />
            </Recharts.LineChart>
          </Recharts.ResponsiveContainer>
        ) : (
          <div className="h-[200px] rounded-lg bg-muted/40 animate-pulse" />
        )}
      </div>

      {/* Streak Visualization */}
      <div className="bg-muted/20 rounded-xl p-4 border border-border">
        <h4 className="text-sm font-semibold text-foreground mb-3">Session Streak</h4>
        <div className="flex gap-1 mb-3">
          {sessions.slice().reverse().map((session) => (
            <div
              key={session.id}
              className="flex-1 h-8 rounded-md bg-primary/80 border border-primary"
              title={`Day ${session.streak_day}`}
            />
          ))}
        </div>
        <div className="text-xs text-muted-foreground">
          {sessions.length} consecutive sessions tracked
        </div>
      </div>

      {/* Green Action Achievements — Step Counter */}
      {greenActions.length > 0 && (
        <div className="bg-muted/20 rounded-xl p-4 border border-border">
          <div className="flex items-center gap-2 mb-3">
            <Footprints className="w-4 h-4 text-primary" />
            <h4 className="text-sm font-semibold text-foreground">Step Achievements</h4>
          </div>
          <div className="space-y-2">
            {greenActions.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between py-2 px-3 rounded-lg bg-background/40 border border-border/50"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {g.verified ? (
                    <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                  ) : (
                    <Footprints className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">
                      {Number(g.value).toLocaleString()} steps
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(g.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                <span
                  className={
                    g.verified
                      ? "text-xs font-bold text-primary tabular-nums"
                      : "text-[10px] text-muted-foreground"
                  }
                >
                  {g.verified ? `+${Number(g.ecoin_awarded).toFixed(2)} EcoPoints` : 'In progress'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance Insight */}
      <div className="bg-primary/5 rounded-xl p-4 border border-primary/10">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">Performance Insight</p>
            <p className="text-xs text-muted-foreground">
              {sessions.length >= 7 
                ? "You've maintained a 7-day streak! Keep it up to unlock bonus earning rates."
                : sessions.length >= 3
                ? `You're on a ${sessions.length}-day streak. Keep earning to reach 7 days and unlock rewards!`
                : "Start earning daily to build your streak and unlock higher earnings."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};