import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Coins, Clock, TrendingUp, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BottomNav } from "@/components/BottomNav";
import { useAuthSession } from "@/hooks/useAuthSession";
import { format } from "date-fns";

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  created_at: string;
}

const Wallet = () => {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const [balance, setBalance] = useState<number>(0);
  const [pendingAmount, setPendingAmount] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const [balRes, txRes, pendRes] = await Promise.all([
          supabase.from("eco_balances").select("balance_points").eq("user_id", userId).maybeSingle(),
          supabase.from("transactions").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
          supabase.from("ecoin_purchases").select("ecoin_amount").eq("user_id", userId).eq("status", "pending"),
        ]);
        if (cancelled) return;
        setBalance(Number(balRes.data?.balance_points ?? 0));
        setTransactions((txRes.data ?? []) as Transaction[]);
        setPendingAmount((pendRes.data ?? []).reduce((s, r) => s + Number(r.ecoin_amount), 0));
      } catch (e) {
        console.error("[Wallet] load error", e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [userId]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-2 px-4 py-3 max-w-md mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation active:scale-[0.97] transition"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Wallet</h1>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-4 space-y-4">
        <Card className="border-border/40 bg-gradient-to-br from-primary/10 via-card to-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <Coins className="w-4 h-4" />
              Available Balance
            </div>
            <div className="text-4xl font-bold tabular-nums tracking-tight">
              {isLoading ? "—" : balance.toFixed(6)}
            </div>
            <div className="text-sm text-muted-foreground mt-1">ECOIN</div>
            {pendingAmount > 0 && (
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                <Clock className="w-3.5 h-3.5" />
                {pendingAmount.toFixed(6)} ECOIN pending verification
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={() => navigate("/buy-ecoin")}
            className="h-12 touch-manipulation active:scale-[0.97]"
          >
            <TrendingUp className="w-4 h-4 mr-2" />
            Buy ECOIN
          </Button>
          <Button
            onClick={() => navigate("/boost")}
            variant="outline"
            className="h-12 touch-manipulation active:scale-[0.97]"
          >
            <Zap className="w-4 h-4 mr-2" />
            Boost
          </Button>
        </div>

        <Card className="border-border/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Transaction History</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No transactions yet
              </p>
            ) : (
              <ul className="divide-y divide-border/40">
                {transactions.map((tx) => {
                  const amount = Number(tx.amount);
                  const positive = amount >= 0;
                  return (
                    <li key={tx.id} className="flex items-center justify-between py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium capitalize truncate">
                          {(tx.description || tx.type || "").replace(/_/g, " ")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {tx.created_at ? format(new Date(tx.created_at), "MMM d, h:mm a") : ""}
                        </p>
                      </div>
                      <span className={`text-sm font-semibold tabular-nums ml-3 ${positive ? "text-green-500" : "text-red-500"}`}>
                        {positive ? "+" : ""}{amount.toFixed(6)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
};

export default Wallet;
