import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, TrendingUp, Coins, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

// Referral reward amount in EcoPoints
const REFERRAL_REWARD_EcoPoints = 0.05;

interface ReferralStatsData {
  totalReferrals: number;
  pendingReferrals: number;
  completedReferrals: number;
  totalEarned: number;
}

export const ReferralStats = () => {
  const [stats, setStats] = useState<ReferralStatsData>({
    totalReferrals: 0,
    pendingReferrals: 0,
    completedReferrals: 0,
    totalEarned: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReferralStats();
  }, []);

  const fetchReferralStats = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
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
      const pendingReferrals = referrals?.filter(
        (r) => r.status === "signed_up" || r.status === "clicked"
      ).length || 0;

      // Each completed referral = 0.05 EcoPoints
      const totalEarned = completedReferrals * REFERRAL_REWARD_EcoPoints;

      setStats({
        totalReferrals,
        pendingReferrals,
        completedReferrals,
        totalEarned,
      });
    } catch (error) {
      console.error("Error fetching referral stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="card-premium">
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
    <Card className="card-premium">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="w-5 h-5 text-primary" />
          Referral Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Pending */}
          <div className="bg-surface rounded-lg p-3 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <UserPlus className="w-4 h-4" />
              <span className="text-xs">Pending</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {stats.pendingReferrals}
            </div>
          </div>

          {/* Successful */}
          <div className="bg-surface rounded-lg p-3 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-xs">Successful</span>
            </div>
            <div className="text-2xl font-bold text-primary">
              {stats.completedReferrals}
            </div>
          </div>
        </div>

        {/* Total Earned */}
        <div className="bg-primary/10 rounded-lg p-4 border border-primary/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Coins className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium text-foreground">Total Earned</span>
            </div>
            <span className="text-xl font-bold text-primary">
              {stats.totalEarned.toFixed(2)} EcoPoints
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Each successful referral earns you {REFERRAL_REWARD_EcoPoints} EcoPoints
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
