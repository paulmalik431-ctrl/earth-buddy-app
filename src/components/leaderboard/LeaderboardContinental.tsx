import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Globe2, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface ContinentalStats {
  id: string;
  continent: string;
  total_eco_mined: number;
  total_co2_offset: number;
  avg_mining_speed: number;
  leading_country: string;
  total_users: number;
}

const continentEmojis: Record<string, string> = {
  "Africa": "🌍",
  "Europe": "🇪🇺",
  "Asia": "🌏",
  "North America": "🌎",
  "South America": "🌎",
  "Oceania": "🌏",
};

export const LeaderboardContinental = () => {
  const [continentalStats, setContinentalStats] = useState<ContinentalStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalGlobalCO2, setTotalGlobalCO2] = useState(0);

  useEffect(() => {
    fetchContinentalStats();
  }, []);

  const fetchContinentalStats = async () => {
    try {
      setLoading(true);
      
      const now = new Date();
      const season = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

      const { data } = await supabase
        .from("continental_stats")
        .select("*")
        .eq("season_month", season)
        .order("total_eco_mined", { ascending: false });

      if (data) {
        setContinentalStats(data as any);
        const totalCO2 = data.reduce((sum, stat) => sum + Number(stat.total_co2_offset), 0);
        setTotalGlobalCO2(totalCO2);
      }
    } catch (error) {
      console.error("Error fetching continental stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankPosition = (index: number) => {
    if (index === 0) return "🥇 #1";
    if (index === 1) return "🥈 #2";
    if (index === 2) return "🥉 #3";
    return `#${index + 1}`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Global Impact Banner */}
      <Card className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/30">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="text-sm text-muted-foreground mb-2">
              🌎 Global Environmental Impact
            </div>
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">
              {totalGlobalCO2.toLocaleString()} tons CO₂
            </div>
            <div className="text-xs text-muted-foreground mt-2">
              offset this season — equivalent to planting{" "}
              <span className="font-semibold text-primary">
                {Math.round(totalGlobalCO2 * 45).toLocaleString()} trees
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Continental Rankings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-primary" />
            Continental Rankings
          </CardTitle>
        </CardHeader>
        <CardContent>
          {continentalStats.length > 0 ? (
            <div className="space-y-4">
              {continentalStats.map((stat, index) => (
                <div
                  key={stat.id}
                  className={`p-4 rounded-lg border transition-all duration-200 hover:scale-[1.02] ${
                    index === 0
                      ? "bg-gradient-to-r from-primary/10 to-primary-dark/10 border-primary/30"
                      : "bg-muted/10 border-border/50"
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">
                        {continentEmojis[stat.continent] || "🌍"}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground text-lg">
                            {stat.continent}
                          </span>
                          <span className="text-sm text-primary font-semibold">
                            {getRankPosition(index)}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          Leading country: {stat.leading_country || "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <div className="text-xs text-muted-foreground">ECO Mined</div>
                      <div className="text-lg font-bold text-primary">
                        {stat.total_eco_mined.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">CO₂ Offset</div>
                      <div className="text-lg font-bold text-green-600 dark:text-green-400">
                        {stat.total_co2_offset.toLocaleString()} tons
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Active Miners</div>
                      <div className="text-lg font-bold text-foreground">
                        {stat.total_users.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-border/50">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Avg Mining Speed</span>
                      <span className="font-semibold text-primary flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {stat.avg_mining_speed.toFixed(3)}x
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Globe2 className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">
                No continental data yet. Start mining to contribute!
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
