import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Medal, Award, TrendingUp, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LeaderboardEntry {
  id: string;
  user_id: string;
  total_mined: number;
  mining_rate: number;
  global_rank: number;
  profiles?: {
    full_name?: string;
    first_name?: string;
    avatar_url?: string;
  };
}

export const LeaderboardGlobal = () => {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [userRank, setUserRank] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentSeason, setCurrentSeason] = useState("");

  useEffect(() => {
    fetchGlobalLeaderboard();

    const interval = setInterval(fetchGlobalLeaderboard, 60000);

    const channel = supabase
      .channel('leaderboard-global')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'eco_balances'
      }, () => {
        clearTimeout((window as any)._lbDebounce);
        (window as any)._lbDebounce = setTimeout(
          fetchGlobalLeaderboard, 2000
        );
      })
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
      clearTimeout((window as any)._lbDebounce);
    };
  }, []);

  const fetchGlobalLeaderboard = async () => {
    try {
      setLoading(true);
      setIsRefreshing(true);
      
      // Get current season (YYYY-MM)
      const now = new Date();
      const season = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      setCurrentSeason(season);

      // Fetch top 100 global leaders
      const { data: leaderData } = await supabase
        .from("leaderboard_current")
        .select("*")
        .eq("season_month", season)
        .order("global_rank", { ascending: true })
        .limit(100);

      if (leaderData && leaderData.length > 0) {
        // Fetch profiles for these users
        const userIds = leaderData.map(l => l.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, first_name, avatar_url")
          .in("id", userIds);

        // Merge profiles with leaderboard data
        const leadersWithProfiles = leaderData.map(leader => ({
          ...leader,
          profiles: profiles?.find(p => p.id === leader.user_id)
        }));
        setLeaders(leadersWithProfiles as any);
      } else {
        setLeaders([]);
      }

      // Fetch current user's rank
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (user) {
        const { data: userData } = await supabase
          .from("leaderboard_current")
          .select("*")
          .eq("user_id", user.id)
          .eq("season_month", season)
          .maybeSingle();

        if (userData) {
          const { data: userProfile } = await supabase
            .from("profiles")
            .select("full_name, first_name, avatar_url")
            .eq("id", user.id)
            .maybeSingle();
          
          setUserRank({ ...userData, profiles: userProfile } as any);
        }
      }
    } catch (error) {
      console.error("Error fetching global leaderboard:", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 3) return <Award className="w-6 h-6 text-amber-600" />;
    return (
      <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
        {rank}
      </div>
    );
  };

  const getBadgeForRank = (rank: number) => {
    if (rank <= 3) return "💎 Diamond";
    if (rank <= 10) return "💍 Platinum";
    if (rank <= 25) return "🏆 Gold";
    if (rank <= 100) return "🥈 Silver";
    return "";
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(10)].map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Season Banner */}
      <Card className="bg-gradient-to-r from-primary/10 to-primary-dark/10 border-primary/30">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Current Season</div>
            <div className="text-2xl font-bold text-primary mt-1">
              {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              🎯 New Mining Season — Compete to rank higher this month!
            </p>
          </div>
        </CardContent>
      </Card>

      {/* User's Rank Card */}
      {userRank && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Your Global Rank
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getRankIcon(userRank.global_rank || 999)}
                <div>
                  <div className="text-2xl font-bold text-primary">
                    #{userRank.global_rank}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {userRank.total_mined.toFixed(3)} ECOIN mined
                  </div>
                </div>
              </div>
              {userRank.global_rank && userRank.global_rank <= 100 && (
                <div className="text-right">
                  <div className="text-sm font-semibold text-primary">
                    {getBadgeForRank(userRank.global_rank)}
                  </div>
                  <div className="text-xs text-muted-foreground">This Season</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Global Leaderboard */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              Global Top 100
            </CardTitle>
            <button
              onClick={fetchGlobalLeaderboard}
              disabled={isRefreshing}
              className="w-8 h-8 rounded-full bg-muted/40 hover:bg-muted/70 flex items-center justify-center transition-colors active:scale-95 touch-manipulation disabled:opacity-50"
              aria-label="Refresh leaderboard"
            >
              <RefreshCw className={cn("w-4 h-4 text-muted-foreground", isRefreshing && "animate-spin")} />
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {leaders.length > 0 ? (
            <div className="space-y-3">
              {leaders.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 hover:scale-[1.02] ${
                    entry.global_rank <= 3
                      ? "bg-gradient-to-r from-primary/10 to-primary-dark/10 border-primary/30"
                      : "bg-muted/10 border-border/50"
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1">
                    {getRankIcon(entry.global_rank || 999)}
                    <div className="flex-1">
                      <div className="font-semibold text-foreground text-sm">
                        {entry.profiles?.full_name ||
                          entry.profiles?.first_name ||
                          "Anonymous Miner"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span>{entry.total_mined.toFixed(3)} ECOIN</span>
                      </div>
                    </div>
                  </div>
                  {entry.global_rank <= 100 && (
                    <div className="text-xs font-semibold text-primary">
                      {getBadgeForRank(entry.global_rank)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">
                No leaderboard data yet. Start mining to compete!
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
