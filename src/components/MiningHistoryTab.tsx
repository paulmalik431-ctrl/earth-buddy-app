import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { motion } from "framer-motion";
import { TrendingUp, Award, Zap, Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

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

export const MiningHistoryTab = () => {
  const [sessions, setSessions] = useState<MiningSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMiningHistory();
  }, []);

  const fetchMiningHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('mining_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'ended')
        .order('started_at', { ascending: false })
        .limit(7);

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error('Error fetching mining history:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartData: ChartData[] = sessions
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
        <div className="bg-card/95 backdrop-blur-xl border border-primary/30 rounded-lg p-3 shadow-[0_0_20px_rgba(0,255,156,0.3)]">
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
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-sm text-muted-foreground">Loading mining history...</p>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="py-12 text-center space-y-4">
        <Calendar className="w-16 h-16 mx-auto text-muted-foreground opacity-50" />
        <div>
          <p className="text-lg font-semibold text-foreground mb-2">No Mining History Yet</p>
          <p className="text-sm text-muted-foreground">
            Complete your first mining session to see your history here
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 py-4"
    >
      {/* Header */}
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground mb-1">
          Mining History (Last 7 Sessions)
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
              <span className="text-xs text-muted-foreground">Total Mined</span>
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
      <div className="bg-muted/20 rounded-2xl p-4 border border-primary/10">
        <h4 className="text-sm font-semibold text-foreground mb-4">Earnings Trend</h4>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData}>
            <defs>
              <linearGradient id="colorEco" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="hsl(var(--primary))" 
              opacity={0.15}
            />
            <XAxis 
              dataKey="date" 
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              tickFormatter={(value) => value.toFixed(3)}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line 
              type="monotone" 
              dataKey="ecoin" 
              stroke="hsl(var(--primary))" 
              strokeWidth={3}
              dot={{ 
                fill: "hsl(var(--primary))", 
                strokeWidth: 2, 
                r: 5,
                filter: "drop-shadow(0 0 6px hsl(var(--primary)))"
              }}
              activeDot={{ 
                r: 8, 
                filter: "drop-shadow(0 0 10px hsl(var(--primary)))"
              }}
              fill="url(#colorEco)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Streak Visualization */}
      <div className="bg-muted/20 rounded-2xl p-4 border border-primary/10">
        <h4 className="text-sm font-semibold text-foreground mb-3">Session Streak</h4>
        <div className="flex gap-1 mb-3">
          {sessions.reverse().map((session, index) => (
            <div
              key={session.id}
              className="flex-1 h-8 rounded-md bg-primary/80 border border-primary transition-all hover:scale-105 cursor-pointer relative group"
              title={`Day ${session.streak_day} – ${session.status === 'ended' ? 'Active ✅' : 'Missed ❌'}`}
            >
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-card/95 backdrop-blur-xl border border-primary/30 rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg z-10">
                Day {session.streak_day}
              </div>
            </div>
          ))}
        </div>
        <div className="text-xs text-muted-foreground">
          {sessions.length} consecutive sessions tracked
        </div>
      </div>

      {/* Performance Insight */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="bg-gradient-to-r from-primary/10 via-primary-bright/10 to-primary/10 rounded-2xl p-4 border border-primary/20"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">Performance Insight</p>
            <p className="text-xs text-muted-foreground">
              {sessions.length >= 7 
                ? "You've maintained a 7-day streak! Keep it up to unlock bonus mining rates."
                : sessions.length >= 3
                ? `You're on a ${sessions.length}-day streak. Keep mining to reach 7 days and unlock rewards!`
                : "Start mining daily to build your streak and unlock higher earnings."}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
