import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Coins, Clock, Trophy, Zap,
  TrendingUp, ChevronRight
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthSession } from "@/hooks/useAuthSession";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  created_at: string;
}

const TX_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  mining:   { icon: "⛏️", label: "Mining",    color: "text-primary" },
  referral: { icon: "👥", label: "Referral",  color: "text-blue-500" },
  bonus:    { icon: "🎁", label: "Bonus",     color: "text-amber-500" },
  boost:    { icon: "⚡", label: "Boost",     color: "text-amber-500" },
  spend:    { icon: "💸", label: "Spent",     color: "text-red-400" },
  support:  { icon: "📺", label: "Ad Reward", color: "text-primary" },
};

const Wallet = () => {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const [balance, setBalance] = useState(0);
  const [streak, setStreak] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const [balRes, txRes, streakRes] = await Promise.all([
          supabase
            .from("eco_balances")
            .select("balance_points")
            .eq("user_id", userId)
            .maybeSingle(),
          supabase
            .from("transactions")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("user_streaks_simple")
            .select("current_streak_days")
            .eq("user_id", userId)
            .maybeSingle(),
        ]);
        if (cancelled) return;
        setBalance(Number(balRes.data?.balance_points ?? 0));
        setTransactions((txRes.data ?? []) as Transaction[]);
        setStreak(Number(streakRes.data?.current_streak_days ?? 0));
      } catch (e) {
        console.error("[Wallet]", e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [userId]);

  const REDEMPTION_DAYS = 365;
  const streakProgress = Math.min((streak / REDEMPTION_DAYS) * 100, 100);
  const daysLeft = Math.max(REDEMPTION_DAYS - streak, 0);
  const isRedeemable = streak >= REDEMPTION_DAYS;

  return (
    <div className="min-h-screen bg-background pb-24 page-enter">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-2 px-4 h-14">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation active:scale-[0.97]"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">Wallet</h1>
        </div>
      </header>

      <main className="px-4 py-4 space-y-4">
        {/* Balance card */}
        <Card className="border-border/50 bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider mb-2">
              <Coins className="w-3.5 h-3.5" />
              Total Balance
            </div>
            <div className="text-4xl font-bold tracking-tight">
              {isLoading ? "—" : balance.toFixed(6)}
            </div>
            <div className="text-sm text-muted-foreground mt-1 font-medium">
              ECOIN
            </div>
          </CardContent>
        </Card>

        {/* 365-day redemption progress */}
        <Card className="border-border/50">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className={cn("w-4 h-4", isRedeemable ? "text-amber-500" : "text-muted-foreground")} />
                <span className="text-sm font-semibold">
                  {isRedeemable ? "Redemption Unlocked! 🎉" : "Redemption Progress"}
                </span>
              </div>
              <span className="text-xs font-bold text-muted-foreground tabular-nums">
                {streak}/{REDEMPTION_DAYS}d
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-2.5 bg-muted/60 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  isRedeemable
                    ? "bg-gradient-to-r from-amber-400 to-yellow-500"
                    : "bg-gradient-to-r from-primary to-emerald-400"
                )}
                style={{ width: `${streakProgress}%` }}
              />
            </div>

            {isRedeemable ? (
              <button
                onClick={() => navigate("/redeem")}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm active:scale-[0.98] transition-transform touch-manipulation flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4" />
                Redeem Your ECOIN
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <p className="text-xs text-muted-foreground leading-relaxed">
                {daysLeft > 0
                  ? `${daysLeft} more consecutive mining days to unlock redemption.`
                  : "Mine today to continue your streak!"}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Boost button */}
        <button
          onClick={() => navigate("/boost")}
          className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border border-amber-500/25 active:scale-[0.98] touch-manipulation"
        >
          <div className="flex items-center gap-3">
            <Zap className="w-5 h-5 text-amber-500" />
            <div className="text-left">
              <div className="text-sm font-bold">Go Boost Premium</div>
              <div className="text-xs text-muted-foreground">
                2x mining · No ads · $9.99/month
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>

        {/* Transaction History */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Transaction History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="px-4 pb-4 space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : transactions.length === 0 ? (
              <div className="px-4 pb-6 text-center">
                <div className="text-4xl mb-2">⛏️</div>
                <div className="text-sm font-semibold mb-1">
                  No transactions yet
                </div>
                <div className="text-xs text-muted-foreground">
                  Start mining to see your earnings here
                </div>
              </div>
            ) : (
              <div className="divide-y divide-border/40">
                {transactions.map((tx) => {
                  const cfg = TX_CONFIG[tx.type] ??
                    { icon: "💰", label: tx.type, color: "text-foreground" };
                  const amt = Number(tx.amount);
                  const positive = amt >= 0;
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-muted/50 flex items-center justify-center text-base shrink-0">
                          {cfg.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {cfg.label}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {tx.created_at
                              ? format(new Date(tx.created_at), "MMM d, h:mm a")
                              : ""}
                          </div>
                        </div>
                      </div>
                      <div
                        className={cn(
                          "text-sm font-bold tabular-nums shrink-0",
                          positive ? "text-primary" : "text-red-400"
                        )}
                      >
                        {positive ? "+" : ""}
                        {amt.toFixed(6)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Wallet;
