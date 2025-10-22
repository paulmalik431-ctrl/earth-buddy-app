import { useState, useEffect } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Calendar, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

const Wallet = () => {
  const navigate = useNavigate();
  const [balance, setBalance] = useState(0);
  const [lifetimePoints, setLifetimePoints] = useState(0);
  const [activeDays, setActiveDays] = useState(0);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    fetchWalletData();
  }, []);

  const fetchWalletData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Fetch balance
      const { data: balanceData } = await supabase
        .from("eco_balances")
        .select("balance_points, lifetime_points")
        .eq("user_id", user.id)
        .maybeSingle();

      if (balanceData) {
        setBalance(Number(balanceData.balance_points) || 0);
        setLifetimePoints(Number(balanceData.lifetime_points) || 0);
      }

      // Fetch streak days
      const { data: streakData } = await supabase
        .from("user_streaks")
        .select("current_streak_days")
        .eq("user_id", user.id)
        .maybeSingle();

      if (streakData) {
        setActiveDays(streakData.current_streak_days || 0);
      }

      // Fetch user name
      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name, first_name")
        .eq("id", user.id)
        .maybeSingle();

      if (profileData) {
        setUserName(profileData.full_name || profileData.first_name || "User");
      }
    } catch (error) {
      console.error("Error fetching wallet data:", error);
    }
  };

  const withdrawalProgress = (activeDays / 365) * 100;
  const daysUntilWithdrawal = Math.max(0, 365 - activeDays);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#012E1A] to-[#001109] pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border px-4 py-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-center bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
            My Wallet
          </h1>
          {userName && (
            <p className="text-sm text-muted-foreground text-center mt-1">
              {userName}
            </p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Balance Card */}
        <Card className="bg-gradient-to-br from-primary/10 via-card to-primary-dark/10 border-primary/30">
          <CardHeader>
            <CardTitle className="text-center text-muted-foreground text-sm">
              Total E-coin Balance
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="text-5xl font-bold text-primary mb-2">
              {balance.toFixed(3)}
            </div>
            <div className="text-sm text-muted-foreground">
              Lifetime: {lifetimePoints.toFixed(3)} E-coins
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <TrendingUp className="w-8 h-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">
                {lifetimePoints.toFixed(1)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Total Mined</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 text-center">
              <Calendar className="w-8 h-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">{activeDays}</div>
              <div className="text-xs text-muted-foreground mt-1">Active Days</div>
            </CardContent>
          </Card>
        </div>

        {/* Withdrawal Card */}
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lock className="w-5 h-5 text-primary" />
              Withdrawal Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-semibold text-primary">
                  {activeDays}/365 days
                </span>
              </div>
              <Progress value={withdrawalProgress} className="h-3" />
            </div>

            <div className="bg-muted/20 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Days remaining:</span>
                <span className="font-bold text-primary text-lg">
                  {daysUntilWithdrawal}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Withdrawals are unlocked after 365 consecutive days of mining to
                ensure long-term commitment to environmental impact.
              </p>
            </div>

            <Button
              variant="default"
              className="w-full"
              disabled={activeDays < 365}
            >
              {activeDays >= 365 ? "Request Withdrawal" : "Locked"}
            </Button>
          </CardContent>
        </Card>

        {/* Info Note */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground text-center leading-relaxed">
              Continue mining daily to maintain your streak and unlock withdrawal
              capabilities. Your E-coins are safely stored and will be available
              once you reach 365 active days.
            </p>
          </CardContent>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
};

export default Wallet;
