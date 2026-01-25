import { useState, useEffect } from "react";
import { BottomNav } from "@/components/BottomNav";
import { BannerAdSlot } from "@/components/ads/BannerAdSlot";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TrendingUp, Calendar, Lock, Zap, History, ArrowDown, Clock, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";

interface Transaction {
  id: string;
  amount: number;
  type: string;
  description: string;
  created_at: string;
}

interface Withdrawal {
  id: string;
  amount: number;
  status: string;
  requested_at: string;
  processed_at: string | null;
  transaction_hash: string | null;
  destination_wallet: string;
}

interface BoostStatus {
  active: boolean;
  value: number;
  expires_at: string | null;
}

const Wallet = () => {
  const navigate = useNavigate();
  const [balance, setBalance] = useState(0);
  const [lifetimePoints, setLifetimePoints] = useState(0);
  const [activeDays, setActiveDays] = useState(0);
  const [userName, setUserName] = useState("");
  const [miningRate, setMiningRate] = useState(0.011415525);
  const [boostStatus, setBoostStatus] = useState<BoostStatus>({ active: false, value: 0, expires_at: null });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [destinationWallet, setDestinationWallet] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [todayMined, setTodayMined] = useState(0);

  useEffect(() => {
    fetchWalletData();
    
    // Set up real-time subscription for balance updates
    const channel = supabase
      .channel('wallet-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'eco_balances' }, () => {
        fetchWalletData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        fetchTransactions();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'withdrawals' }, () => {
        fetchWithdrawals();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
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

      // Fetch active boost
      const { data: boostData } = await supabase
        .from("boosts")
        .select("*")
        .eq("user_id", user.id)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (boostData) {
        setBoostStatus({
          active: true,
          value: Number(boostData.value),
          expires_at: boostData.expires_at
        });
      } else {
        setBoostStatus({ active: false, value: 0, expires_at: null });
      }

      // Fetch today's mining
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data: todayData } = await supabase
        .from("transactions")
        .select("amount")
        .eq("user_id", user.id)
        .eq("type", "mining")
        .gte("created_at", today.toISOString());

      if (todayData) {
        const total = todayData.reduce((sum, t) => sum + Number(t.amount), 0);
        setTodayMined(total);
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

      await fetchTransactions();
      await fetchWithdrawals();
    } catch (error) {
      console.error("Error fetching wallet data:", error);
    }
  };

  const fetchTransactions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (data) {
        setTransactions(data);
      }
    } catch (error) {
      console.error("Error fetching transactions:", error);
    }
  };

  const fetchWithdrawals = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("withdrawals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (data) {
        setWithdrawals(data);
      }
    } catch (error) {
      console.error("Error fetching withdrawals:", error);
    }
  };

  const handleWithdrawalRequest = async () => {
    if (!destinationWallet.trim()) {
      toast.error("Please enter a destination wallet address");
      return;
    }

    if (balance <= 0) {
      toast.error("Insufficient balance for withdrawal");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from("withdrawals")
        .insert({
          user_id: user.id,
          amount: balance,
          destination_wallet: destinationWallet,
          status: "pending"
        });

      if (error) throw error;

      toast.success("Withdrawal request submitted successfully! Processing may take up to 48 hours.");
      setShowWithdrawalModal(false);
      setDestinationWallet("");
      fetchWalletData();
    } catch (error) {
      console.error("Error submitting withdrawal:", error);
      toast.error("Failed to submit withdrawal request");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved": return "text-green-500";
      case "pending": return "text-yellow-500";
      case "rejected": return "text-red-500";
      case "processing": return "text-blue-500";
      default: return "text-muted-foreground";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved": return <CheckCircle className="w-4 h-4" />;
      case "rejected": return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "mining": return "text-green-500";
      case "bonus": return "text-blue-500";
      case "support": return "text-purple-500";
      case "withdrawal": return "text-red-500";
      case "referral": return "text-yellow-500";
      default: return "text-muted-foreground";
    }
  };

  const withdrawalProgress = (activeDays / 365) * 100;
  const daysUntilWithdrawal = Math.max(0, 365 - activeDays);
  const effectiveMiningRate = miningRate * (1 + (boostStatus.active ? boostStatus.value : 0));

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
              Total ECOIN Balance
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="text-5xl font-bold text-primary mb-2">
              {balance.toFixed(6)}
            </div>
            <div className="text-sm text-muted-foreground">
              Lifetime: {lifetimePoints.toFixed(6)} ECOIN
            </div>
          </CardContent>
        </Card>

        {/* Mining Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Zap className="w-5 h-5 text-primary" />
              Mining Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Current Speed</span>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{effectiveMiningRate.toFixed(6)} ECOIN/hr</span>
                {boostStatus.active && (
                  <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full animate-pulse">
                    +{(boostStatus.value * 100).toFixed(0)}% Boost
                  </span>
                )}
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Mined Today</span>
              <span className="font-semibold text-primary">{todayMined.toFixed(6)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Active Days</span>
              <span className="font-semibold">{activeDays}/365</span>
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <TrendingUp className="w-8 h-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">
                {lifetimePoints.toFixed(3)}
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

        {/* Transactions History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <History className="w-5 h-5 text-primary" />
              Recent Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No transactions yet. Start mining to earn ECOIN!
              </p>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium capitalize ${getTypeColor(tx.type)}`}>
                          {tx.type}
                        </span>
                      </div>
                      {tx.description && (
                        <p className="text-xs text-muted-foreground mt-1">{tx.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(tx.created_at), "dd MMM, HH:mm")}
                      </p>
                    </div>
                    <div className={`font-bold ${tx.amount >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {tx.amount >= 0 ? '+' : ''}{tx.amount.toFixed(6)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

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
              onClick={() => setShowWithdrawalModal(true)}
            >
              <ArrowDown className="w-4 h-4 mr-2" />
              {activeDays >= 365 ? "Request Withdrawal" : "Locked"}
            </Button>
          </CardContent>
        </Card>

        {/* Withdrawal History */}
        {withdrawals.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <History className="w-5 h-5 text-primary" />
                Withdrawal History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {withdrawals.map((withdrawal) => (
                  <div key={withdrawal.id} className="p-3 bg-muted/20 rounded-lg space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold">
                        {withdrawal.amount.toFixed(6)} ECOIN
                      </span>
                      <div className={`flex items-center gap-1 text-sm ${getStatusColor(withdrawal.status)}`}>
                        {getStatusIcon(withdrawal.status)}
                        <span className="capitalize">{withdrawal.status}</span>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>Requested: {format(new Date(withdrawal.requested_at), "dd MMM yyyy, HH:mm")}</p>
                      {withdrawal.processed_at && (
                        <p>Processed: {format(new Date(withdrawal.processed_at), "dd MMM yyyy, HH:mm")}</p>
                      )}
                      <p className="truncate">To: {withdrawal.destination_wallet}</p>
                      {withdrawal.transaction_hash && (
                        <p className="truncate font-mono">TX: {withdrawal.transaction_hash}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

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

      {/* Withdrawal Modal */}
      <Dialog open={showWithdrawalModal} onOpenChange={setShowWithdrawalModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Withdrawal</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 text-center">
              <p className="text-sm text-muted-foreground mb-1">Withdrawal Amount</p>
              <p className="text-3xl font-bold text-primary">{balance.toFixed(6)} E-coins</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wallet">Destination Wallet Address</Label>
              <Input
                id="wallet"
                placeholder="Enter your wallet address or email"
                value={destinationWallet}
                onChange={(e) => setDestinationWallet(e.target.value)}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Enter a crypto wallet address or email for fiat payout
              </p>
            </div>
            <div className="space-y-3 pt-4">
              <Button
                onClick={handleWithdrawalRequest}
                disabled={isSubmitting || !destinationWallet.trim()}
                className="w-full"
              >
                {isSubmitting ? "Submitting..." : "Submit Withdrawal Request"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowWithdrawalModal(false)}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center leading-relaxed">
              Your withdrawal request will be reviewed and processed within 48 hours.
              You will receive a confirmation once approved.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Banner ad above bottom nav */}
      <BannerAdSlot className="fixed bottom-16 left-0 right-0 z-30" />
      
      <BottomNav />
    </div>
  );
};

export default Wallet;
