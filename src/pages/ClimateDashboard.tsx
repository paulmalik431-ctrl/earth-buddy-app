import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Globe, Leaf, Zap, Users, Award } from "lucide-react";
import { LeaderboardGlobal } from "@/components/leaderboard/LeaderboardGlobal";
import { LeaderboardContinental } from "@/components/leaderboard/LeaderboardContinental";
import { BottomNav } from "@/components/BottomNav";

interface GlobalStats {
  totalEcoMined: number;
  co2Offset: number;
  activeMiners: number;
  renewablePower: number;
  leadingContinent: string;
}

export default function ClimateDashboard() {
  const [stats, setStats] = useState<GlobalStats>({
    totalEcoMined: 0,
    co2Offset: 0,
    activeMiners: 0,
    renewablePower: 0,
    leadingContinent: "Loading...",
  });

  const [continentalData, setContinentalData] = useState<any[]>([]);

  useEffect(() => {
    fetchGlobalStats();
    const interval = setInterval(fetchGlobalStats, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchGlobalStats = async () => {
    try {
      // Fetch total ECO mined from all balances
      const { data: balances } = await supabase
        .from("eco_balances")
        .select("lifetime_points");

      const totalEco = balances?.reduce((sum, b) => sum + Number(b.lifetime_points || 0), 0) || 0;

      // Fetch active mining sessions
      const { data: sessions } = await supabase
        .from("mining_sessions")
        .select("id")
        .eq("status", "active");

      const activeCount = sessions?.length || 0;

      // Fetch continental stats for leading continent
      const { data: continents } = await supabase
        .from("continental_stats")
        .select("*")
        .order("total_eco_mined", { ascending: false });

      setContinentalData(continents || []);

      const leading = continents?.[0]?.continent || "Africa";

      setStats({
        totalEcoMined: totalEco,
        co2Offset: totalEco * 2, // 1 ECO = 2kg CO₂
        activeMiners: activeCount,
        renewablePower: totalEco * 0.66, // Approximate kWh conversion
        leadingContinent: leading,
      });
    } catch (error) {
      console.error("Error fetching global stats:", error);
    }
  };

  const metrics = [
    {
      icon: Leaf,
      label: "Total ECO Mined",
      value: stats.totalEcoMined.toLocaleString(),
      suffix: "ECO",
      color: "text-green-400",
      bgColor: "bg-green-500/10",
    },
    {
      icon: Globe,
      label: "CO₂ Offset",
      value: stats.co2Offset.toLocaleString(),
      suffix: "tons",
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
    },
    {
      icon: Users,
      label: "Active Miners",
      value: stats.activeMiners.toLocaleString(),
      suffix: "",
      color: "text-purple-400",
      bgColor: "bg-purple-500/10",
    },
    {
      icon: Zap,
      label: "Renewable Power",
      value: Math.floor(stats.renewablePower).toLocaleString(),
      suffix: "kWh",
      color: "text-yellow-400",
      bgColor: "bg-yellow-500/10",
    },
    {
      icon: Award,
      label: "Leading Continent",
      value: stats.leadingContinent,
      suffix: "",
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background/95 to-primary/5 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Globe className="w-6 h-6 text-primary" />
            Live Climate Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time environmental impact across the globe
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Live Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {metrics.map((metric, index) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`p-4 ${metric.bgColor} border-none`}>
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">{metric.label}</p>
                    <div className="flex items-baseline gap-1">
                      <motion.span
                        key={metric.value}
                        initial={{ scale: 1.2 }}
                        animate={{ scale: 1 }}
                        className={`text-2xl font-bold ${metric.color}`}
                      >
                        {metric.value}
                      </motion.span>
                      {metric.suffix && (
                        <span className="text-xs text-muted-foreground">
                          {metric.suffix}
                        </span>
                      )}
                    </div>
                  </div>
                  <metric.icon className={`w-8 h-8 ${metric.color} opacity-50`} />
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Eco Message */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center py-4"
        >
          <p className="text-lg font-medium text-primary animate-pulse">
            "Every ECO mined moves the planet closer to net-zero."
          </p>
        </motion.div>

        {/* Continental Stats */}
        {continentalData.length > 0 && (
          <Card className="p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              Continental Impact
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {continentalData.map((continent) => (
                <div
                  key={continent.id}
                  className="p-4 rounded-lg bg-muted/50 space-y-2"
                >
                  <h3 className="font-bold text-lg">{continent.continent}</h3>
                  <div className="space-y-1 text-sm">
                    <p className="flex justify-between">
                      <span className="text-muted-foreground">ECO Mined:</span>
                      <span className="font-semibold text-primary">
                        {Number(continent.total_eco_mined).toLocaleString()}
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-muted-foreground">CO₂ Offset:</span>
                      <span className="font-semibold">
                        {Number(continent.total_co2_offset).toLocaleString()} tons
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-muted-foreground">Total Users:</span>
                      <span className="font-semibold">{continent.total_users}</span>
                    </p>
                    {continent.leading_country && (
                      <p className="flex justify-between">
                        <span className="text-muted-foreground">Leading:</span>
                        <span className="font-semibold">{continent.leading_country}</span>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Leaderboards */}
        <Card className="p-6">
          <Tabs defaultValue="global" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="global">Global Rankings</TabsTrigger>
              <TabsTrigger value="continental">Continental Rankings</TabsTrigger>
            </TabsList>
            <TabsContent value="global" className="mt-4">
              <LeaderboardGlobal />
            </TabsContent>
            <TabsContent value="continental" className="mt-4">
              <LeaderboardContinental />
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
}
