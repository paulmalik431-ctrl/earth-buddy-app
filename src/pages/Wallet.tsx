import { useState, useEffect } from "react";
import { BannerAdSlot } from "@/components/ads/BannerAdSlot";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TrendingUp, Calendar, Lock, Zap, History, ArrowDown, Clock, CheckCircle, XCircle, Wallet as WalletIcon, ShoppingCart, Fuel, BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";

interface Transaction { id: string; amount: number; type: string; description: string; created_at: string; }
interface Withdrawal { id: string; amount: number; status: string; requested_at: string; processed_at: string | null; transaction_hash: string | null; destination_wallet: string; }

const Wallet = () => {
  const navigate = useNavigate();
  const [balance, setBalance] = useState(0);
  const [lifetimePoints, setLifetimePoints] = useState(0);
  const [activeDays, setActiveDays] = useState(0);
  const [miningRate] = useState(0.011415525);
  const [boostValue, setBoostValue] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [destinationWallet, setDestinationWallet] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [todayMined, setTodayMined] = useState(0);

  // Cache user ID to avoid repeated auth calls
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { navigate("/auth"); return; }
      setUserId(session.user.id);
    };
    init();
  }, [navigate]);

  useEffect(() => {
    if (!userId) return;
    fetchWalletData(userId);
    const channel = supabase.channel('wallet-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'eco_balances', filter: `user_id=eq.${userId}` }, () => fetchWalletData(userId))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${userId}` }, () => fetchTransactions(userId))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  const fetchWalletData = async (uid: string) => {
    const [{ data: bal }, { data: str }, { data: boost }] = await Promise.all([
      supabase.from("eco_balances").select("balance_points, lifetime_points").eq("user_id", uid).maybeSingle(),
      supabase.from("user_streaks").select("current_streak_days").eq("user_id", uid).maybeSingle(),
      supabase.from("boosts").select("value").eq("user_id", uid).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    setBalance(Number(bal?.balance_points) || 0);
    setLifetimePoints(Number(bal?.lifetime_points) || 0);
    setActiveDays(str?.current_streak_days || 0);
    setBoostValue(Number(boost?.value) || 0);
    const today = new Date(); today.setHours(0,0,0,0);
    const { data: td } = await supabase.from("transactions").select("amount").eq("user_id", uid).eq("type", "mining").gte("created_at", today.toISOString()).limit(50);
    setTodayMined(td?.reduce((s, t) => s + Number(t.amount), 0) || 0);
    fetchTransactions(uid);
    fetchWithdrawals(uid);
  };

  const fetchTransactions = async (uid: string) => {
    const { data } = await supabase.from("transactions").select("id, amount, type, description, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(20);
    if (data) setTransactions(data);
  };

  const fetchWithdrawals = async (uid: string) => {
    const { data } = await supabase.from("withdrawals").select("id, amount, status, requested_at, processed_at, transaction_hash, destination_wallet").eq("user_id", uid).order("created_at", { ascending: false }).limit(20);
    if (data) setWithdrawals(data);
  };

  const handleWithdrawalRequest = async () => {
    if (!destinationWallet.trim()) { toast.error("Enter a wallet address"); return; }
    if (balance <= 0) { toast.error("Insufficient balance"); return; }
    if (!userId) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("withdrawals").insert({ user_id: userId, amount: balance, destination_wallet: destinationWallet, status: "pending" });
      if (error) throw error;
      toast.success("Withdrawal request submitted!");
      setShowWithdrawalModal(false);
      setDestinationWallet("");
      fetchWalletData(userId);
    } catch { toast.error("Failed to submit"); } finally { setIsSubmitting(false); }
  };

  const effectiveRate = miningRate * (1 + boostValue);
  const withdrawalProgress = (activeDays / 365) * 100;
  const daysLeft = Math.max(0, 365 - activeDays);

  const getTypeColor = (t: string) => {
    const m: Record<string,string> = { mining: 'text-primary', bonus: 'text-info', referral: 'text-warning', withdrawal: 'text-destructive' };
    return m[t] || 'text-muted-foreground';
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/50 px-5 py-4 safe-top">
        <div className="max-w-md mx-auto flex items-center justify-center gap-2">
          <WalletIcon className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold text-foreground">My Wallet</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto px-5 py-5 space-y-5">
        {/* Balance hero */}
        <div className="card-premium p-6 text-center">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-2">Total Ecoin Balance</p>
          <div className="text-4xl font-bold text-primary font-mono tabular-nums mb-1">
            {balance.toFixed(6)}
          </div>
          <p className="text-xs text-muted-foreground">
            Lifetime: {lifetimePoints.toFixed(6)} ECOIN
          </p>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-4 gap-3">
          <Button variant="outline" onClick={() => navigate("/buy-ecoin")} className="flex flex-col items-center gap-1.5 h-auto py-3">
            <ShoppingCart className="w-5 h-5 text-primary" />
            <span className="text-xs font-medium">Buy</span>
          </Button>
          <Button variant="outline" onClick={() => navigate("/redeem-fuel")} className="flex flex-col items-center gap-1.5 h-auto py-3">
            <Fuel className="w-5 h-5 text-primary" />
            <span className="text-xs font-medium">Redeem</span>
          </Button>
          <Button variant="outline" onClick={() => navigate("/arbitrage")} className="flex flex-col items-center gap-1.5 h-auto py-3">
            <BarChart3 className="w-5 h-5 text-primary" />
            <span className="text-xs font-medium">Arbitrage</span>
          </Button>
          <Button variant="outline" onClick={() => navigate("/boost")} className="flex flex-col items-center gap-1.5 h-auto py-3 border-yellow-500/30">
            <Zap className="w-5 h-5 text-yellow-500" />
            <span className="text-xs font-medium">Boost</span>
          </Button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Speed', value: `${effectiveRate.toFixed(4)}`, sub: '/hr', icon: Zap },
            { label: 'Today', value: todayMined.toFixed(4), sub: '', icon: TrendingUp },
            { label: 'Days', value: `${activeDays}`, sub: '/365', icon: Calendar },
          ].map(s => (
            <div key={s.label} className="card-premium p-3 text-center">
              <s.icon className="w-5 h-5 text-primary mx-auto mb-1.5" />
              <div className="text-base font-bold text-foreground tabular-nums">{s.value}<span className="text-muted-foreground text-xs">{s.sub}</span></div>
              <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {boostValue > 0 && (
          <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary/8 border border-primary/15">
            <Zap className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-primary">+{(boostValue * 100).toFixed(0)}% Boost Active</span>
          </div>
        )}

        {/* Withdrawal progress */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              Withdrawal Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-semibold text-primary">{activeDays}/365 days</span>
              </div>
              <Progress value={withdrawalProgress} className="h-2.5" />
            </div>
            <div className="rounded-xl bg-muted/30 p-4">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-2xl font-bold text-primary tabular-nums">{daysLeft}</span>
                <span className="text-sm text-muted-foreground">days remaining</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Mine daily to unlock withdrawals. Your ECOIN is safely stored and growing.
              </p>
            </div>
            <Button className="w-full" disabled={activeDays < 365} onClick={() => setShowWithdrawalModal(true)}>
              <ArrowDown className="w-4 h-4 mr-2" />
              {activeDays >= 365 ? "Request Withdrawal" : `Locked — ${daysLeft} days left`}
            </Button>
          </CardContent>
        </Card>

        {/* Transactions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <History className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground mb-1">No activity yet</p>
                <p className="text-xs text-muted-foreground">Start mining to see your transactions</p>
              </div>
            ) : (
              <div className="space-y-1">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                    <div>
                      <span className={`text-sm font-medium capitalize ${getTypeColor(tx.type)}`}>{tx.type}</span>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {format(new Date(tx.created_at), "dd MMM, HH:mm")}
                      </p>
                    </div>
                    <span className={`font-mono text-sm font-semibold ${tx.amount >= 0 ? 'text-primary' : 'text-destructive'}`}>
                      {tx.amount >= 0 ? '+' : ''}{tx.amount.toFixed(6)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Withdrawal history */}
        {withdrawals.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Withdrawal History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {withdrawals.map((w) => (
                <div key={w.id} className="p-3 rounded-xl bg-muted/20 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold">{w.amount.toFixed(6)} ECOIN</span>
                    <div className="flex items-center gap-1 text-xs capitalize">
                      {w.status === 'approved' ? <CheckCircle className="w-3.5 h-3.5 text-primary" /> : w.status === 'rejected' ? <XCircle className="w-3.5 h-3.5 text-destructive" /> : <Clock className="w-3.5 h-3.5 text-warning" />}
                      <span>{w.status}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">To: {w.destination_wallet}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <BannerAdSlot className="rounded-2xl overflow-hidden" />
      </div>

      {/* Withdrawal modal */}
      <Dialog open={showWithdrawalModal} onOpenChange={setShowWithdrawalModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Request Withdrawal</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="card-premium p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Amount</p>
              <p className="text-3xl font-bold text-primary font-mono">{balance.toFixed(6)}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wallet">Destination Wallet</Label>
              <Input id="wallet" placeholder="Enter wallet address or email" value={destinationWallet} onChange={(e) => setDestinationWallet(e.target.value)} />
            </div>
            <Button onClick={handleWithdrawalRequest} disabled={isSubmitting || !destinationWallet.trim()} className="w-full">
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      
    </div>
  );
};

export default Wallet;
