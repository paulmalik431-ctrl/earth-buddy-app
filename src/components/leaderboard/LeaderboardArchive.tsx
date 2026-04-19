import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Trophy, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ArchivedEntry {
  id: string;
  user_id: string;
  season_month: string;
  total_mined: number;
  global_rank: number;
  co2_offset: number;
  reward_boost: number;
  badge_earned: string;
  profiles?: {
    full_name?: string;
    first_name?: string;
  };
}

export const LeaderboardArchive = () => {
  const [archivedSeasons, setArchivedSeasons] = useState<string[]>([]);
  const [selectedSeason, setSelectedSeason] = useState("");
  const [archivedData, setArchivedData] = useState<ArchivedEntry[]>([]);
  const [userArchive, setUserArchive] = useState<ArchivedEntry | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchArchivedSeasons();
  }, []);

  useEffect(() => {
    if (selectedSeason) {
      fetchArchivedData();
    }
  }, [selectedSeason]);

  const fetchArchivedSeasons = async () => {
    try {
      // Get distinct seasons from archive
      const { data } = await supabase
        .from("leaderboard_archive")
        .select("season_month")
        .order("season_month", { ascending: false });

      if (data) {
        const uniqueSeasons = [...new Set(data.map((d) => d.season_month))];
        setArchivedSeasons(uniqueSeasons);
        if (uniqueSeasons.length > 0) {
          setSelectedSeason(uniqueSeasons[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching archived seasons:", error);
    }
  };

  const fetchArchivedData = async () => {
    try {
      setLoading(true);

      // Fetch top 10 for selected season
      const { data: topData } = await supabase
        .from("leaderboard_archive")
        .select("*")
        .eq("season_month", selectedSeason)
        .order("global_rank", { ascending: true })
        .limit(10);

      if (topData && topData.length > 0) {
        // Fetch profiles for these users
        const userIds = topData.map(l => l.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, first_name")
          .in("id", userIds);

        // Merge profiles with archived data
        const dataWithProfiles = topData.map(entry => ({
          ...entry,
          profiles: profiles?.find(p => p.id === entry.user_id)
        }));
        setArchivedData(dataWithProfiles as any);
      } else {
        setArchivedData([]);
      }

      // Fetch user's archived data
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (user) {
        const { data: userData } = await supabase
          .from("leaderboard_archive")
          .select("*")
          .eq("user_id", user.id)
          .eq("season_month", selectedSeason)
          .maybeSingle();

        if (userData) {
          const { data: userProfile } = await supabase
            .from("profiles")
            .select("full_name, first_name")
            .eq("id", user.id)
            .maybeSingle();
          
          setUserArchive({ ...userData, profiles: userProfile } as any);
        } else {
          setUserArchive(null);
        }
      }
    } catch (error) {
      console.error("Error fetching archived data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatSeasonName = (seasonMonth: string) => {
    const [year, month] = seasonMonth.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const getBadgeEmoji = (badge: string) => {
    if (badge === "diamond") return "💎";
    if (badge === "platinum") return "💍";
    if (badge === "gold") return "🏆";
    if (badge === "silver") return "🥈";
    return "🎖️";
  };

  return (
    <div className="space-y-6">
      {/* Season Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="w-5 h-5 text-primary" />
            Archived Seasons
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedSeason} onValueChange={setSelectedSeason}>
            <SelectTrigger>
              <SelectValue placeholder="Select a past season" />
            </SelectTrigger>
            <SelectContent>
              {archivedSeasons.map((season) => (
                <SelectItem key={season} value={season}>
                  {formatSeasonName(season)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {archivedSeasons.length === 0 && (
            <p className="text-sm text-muted-foreground mt-2 text-center">
              No archived seasons yet. Complete the current season first!
            </p>
          )}
        </CardContent>
      </Card>

      {selectedSeason && (
        <>
          {/* User's Archived Performance */}
          {userArchive && (
            <Card className="border-primary/50 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-sm">
                  Your {formatSeasonName(selectedSeason)} Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-muted-foreground">Final Rank</div>
                    <div className="text-2xl font-bold text-primary">
                      #{userArchive.global_rank}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">ECO Earned</div>
                    <div className="text-2xl font-bold text-primary">
                      {userArchive.total_mined.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">CO₂ Offset</div>
                    <div className="text-lg font-semibold text-green-600 dark:text-green-400">
                      {userArchive.co2_offset.toFixed(2)} tons
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Badge Earned</div>
                    <div className="text-lg font-semibold text-foreground">
                      {getBadgeEmoji(userArchive.badge_earned)}{" "}
                      {userArchive.badge_earned || "None"}
                    </div>
                  </div>
                </div>
                {userArchive.reward_boost > 0 && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Reward Bonus</span>
                      <span className="text-sm font-bold text-primary flex items-center gap-1">
                        <TrendingUp className="w-4 h-4" />
                        +{userArchive.reward_boost.toFixed(2)}x boost
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Top 10 Archive */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-primary" />
                {formatSeasonName(selectedSeason)} Top 10
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : archivedData.length > 0 ? (
                <div className="space-y-3">
                  {archivedData.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-3 bg-muted/10 rounded-lg border border-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-xl font-bold text-primary">
                          #{entry.global_rank}
                        </div>
                        <div>
                          <div className="font-medium text-foreground text-sm">
                            {entry.profiles?.full_name ||
                              entry.profiles?.first_name ||
                              "Anonymous Miner"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {entry.total_mined.toFixed(3)} E-coins
                          </div>
                        </div>
                      </div>
                      {entry.badge_earned && (
                        <div className="text-sm">
                          {getBadgeEmoji(entry.badge_earned)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-sm text-muted-foreground">
                    No archived data for this season
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
