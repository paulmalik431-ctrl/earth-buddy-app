import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LeaderboardEntry {
  id: string;
  user_id: string;
  total_mined: number;
  mining_rate: number;
  regional_rank: number;
  country: string;
  co2_offset: number;
  profiles?: {
    full_name?: string;
    first_name?: string;
  };
}

const countries = [
  "Kenya", "Nigeria", "South Africa", "Ghana", "Uganda",
  "United States", "Canada", "Mexico", "Brazil", "Argentina",
  "United Kingdom", "Germany", "France", "Spain", "Italy",
  "India", "China", "Japan", "South Korea", "Singapore",
  "Australia", "New Zealand"
];

export const LeaderboardRegional = () => {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentSeason, setCurrentSeason] = useState("");

  useEffect(() => {
    const now = new Date();
    const season = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    setCurrentSeason(season);
  }, []);

  useEffect(() => {
    if (selectedCountry) {
      fetchRegionalLeaderboard();
    }
  }, [selectedCountry, currentSeason]);

  const fetchRegionalLeaderboard = async () => {
    try {
      setLoading(true);
      
      const { data } = await supabase
        .from("leaderboard_current")
        .select("*")
        .eq("season_month", currentSeason)
        .eq("country", selectedCountry)
        .order("regional_rank", { ascending: true })
        .limit(50);

      if (data && data.length > 0) {
        // Fetch profiles for these users
        const userIds = data.map(l => l.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, first_name")
          .in("id", userIds);

        // Merge profiles with leaderboard data
        const leadersWithProfiles = data.map(leader => ({
          ...leader,
          profiles: profiles?.find(p => p.id === leader.user_id)
        }));
        setLeaders(leadersWithProfiles as any);
      } else {
        setLeaders([]);
      }
    } catch (error) {
      console.error("Error fetching regional leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  };

  return (
    <div className="space-y-6">
      {/* Country Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="w-5 h-5 text-primary" />
            Select Region
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedCountry} onValueChange={setSelectedCountry}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a country" />
            </SelectTrigger>
            <SelectContent>
              {countries.map((country) => (
                <SelectItem key={country} value={country}>
                  {country}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Regional Leaderboard */}
      {selectedCountry && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              {selectedCountry} Top Miners
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : leaders.length > 0 ? (
              <div className="space-y-3">
                {leaders.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-3 bg-muted/10 rounded-lg border border-border/50 hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-2xl">
                        {getRankBadge(entry.regional_rank || 999)}
                      </div>
                      <div>
                        <div className="font-medium text-foreground text-sm">
                          {entry.profiles?.full_name ||
                            entry.profiles?.first_name ||
                            "Anonymous Miner"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {entry.total_mined.toFixed(3)} E-coins • {entry.co2_offset.toFixed(2)} tons CO₂
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground">
                  No miners from {selectedCountry} yet. Be the first!
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
