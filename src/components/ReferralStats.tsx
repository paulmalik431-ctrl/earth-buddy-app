import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Clock, Zap, Gift } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface ReferralStatsData {
  totalReferrals: number;
  completedReferrals: number;
  totalBoostMinutes: number;
  permanentBoostRate: number;
}

export const ReferralStats = () => {
  const [stats, setStats] = useState<ReferralStatsData>({
    totalReferrals: 0,
    completedReferrals: 0,
    totalBoostMinutes: 0,
    permanentBoostRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReferralStats();
  }, []);

  const fetchReferralStats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch all referrals where user is inviter
      const { data: referrals, error: referralsError } = await supabase
        .from("referrals")
        .select("status, created_at")
        .eq("inviter_id", user.id);

      if (referralsError) {
        console.error("Error fetching referrals:", referralsError);
        return;
      }

      const totalReferrals = referrals?.length || 0;
      const completedReferrals = referrals?.filter(
        (r) => r.status === "completed" || r.status === "first_session_complete"
      ).length || 0;

      // Each completed referral = 30 min boost time
      const totalBoostMinutes = completedReferrals * 30;

      // Fetch permanent referral boosts
      const { data: boosts, error: boostsError } = await supabase
        .from("boosts")
        .select("value")
        .eq("user_id", user.id)
        .eq("type", "referral");

      if (boostsError) {
        console.error("Error fetching boosts:", boostsError);
      }

      const permanentBoostRate = boosts?.reduce((sum, b) => sum + Number(b.value), 0) || 0;

      setStats({
        totalReferrals,
        completedReferrals,
        totalBoostMinutes,
        permanentBoostRate,
      });
    } catch (error) {
      console.error("Error fetching referral stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatBoostTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-primary/5 to-card border-primary/20">
        <CardContent className="pt-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/2"></div>
            <div className="h-8 bg-muted rounded w-1/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-primary/10 to-card border-primary/30">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Gift className="w-5 h-5 text-primary" />
          Referral Rewards
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {/* Total Referrals */}
          <div className="bg-background/50 rounded-lg p-3 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Users className="w-4 h-4" />
              <span className="text-xs">Referred</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {stats.completedReferrals}
              <span className="text-sm text-muted-foreground font-normal">
                /{stats.totalReferrals}
              </span>
            </div>
          </div>

          {/* Boost Time Earned */}
          <div className="bg-background/50 rounded-lg p-3 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Clock className="w-4 h-4" />
              <span className="text-xs">Boost Earned</span>
            </div>
            <div className="text-2xl font-bold text-primary">
              {formatBoostTime(stats.totalBoostMinutes)}
            </div>
          </div>
        </div>

        {/* Permanent Boost Rate */}
        <div className="bg-primary/10 rounded-lg p-3 border border-primary/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm text-foreground">Permanent Rate Boost</span>
            </div>
            <span className="text-lg font-bold text-primary">
              +{(stats.permanentBoostRate * 100).toFixed(0)}%
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Earned from successful referrals
          </p>
        </div>

        {/* Reward Info */}
        <div className="text-xs text-muted-foreground bg-muted/20 rounded-lg p-3">
          <p className="font-medium text-foreground mb-1">🎁 Rewards per referral:</p>
          <ul className="space-y-0.5">
            <li>• 30 min boost time (1.5x mining)</li>
            <li>• +5% permanent rate boost</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
