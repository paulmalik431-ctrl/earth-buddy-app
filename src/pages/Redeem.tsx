import { useNavigate } from "react-router-dom";
import { ArrowLeft, Lock, Trophy, ChevronRight } from "lucide-react";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const Redeem = () => {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const [streak, setStreak] = useState(0);
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const isUnlocked = streak >= 365;
  const daysLeft = Math.max(365 - streak, 0);
  const progress = Math.min((streak / 365) * 100, 100);

  useEffect(() => {
    if (!userId) return;
    Promise.all([
      supabase
        .from("eco_balances")
        .select("balance_points")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("user_streaks_simple")
        .select("current_streak_days")
        .eq("user_id", userId)
        .maybeSingle(),
    ]).then(([bal, str]) => {
      setBalance(Number(bal.data?.balance_points ?? 0));
      setStreak(Number(str.data?.current_streak_days ?? 0));
      setIsLoading(false);
    });
  }, [userId]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-2 px-4 h-14">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">Redeem EcoPoints</h1>
        </div>
      </header>

      <main className="px-4 py-4 space-y-4">
        {/* Status card */}
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl border p-6 text-center",
            isUnlocked
              ? "border-amber-500/30 bg-gradient-to-br from-amber-500/15 to-yellow-500/5"
              : "border-border/50 bg-card"
          )}
        >
          {isUnlocked ? (
            <>
              <Trophy className="w-12 h-12 text-amber-500 mx-auto mb-3" />
              <h2 className="text-2xl font-bold mb-2">Redemption Unlocked!</h2>
              <p className="text-sm text-muted-foreground mb-4">
                365-day streak achieved. You can now redeem your{" "}
                <span className="font-bold text-foreground">
                  {balance.toFixed(4)} EcoPoints
                </span>
                .
              </p>
              <div className="text-xs text-amber-500/90 bg-amber-500/10 rounded-lg px-3 py-2 font-medium">
                🚀 Redemption marketplace coming soon. You're on the early access list!
              </div>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                <Lock className="w-7 h-7 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-bold mb-2">Locked</h2>
              <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                Earn every day for{" "}
                <span className="font-bold text-foreground">
                  365 consecutive days
                </span>{" "}
                to unlock EcoPoints redemption.
              </p>
              <div className="text-5xl font-bold tracking-tight mb-1 tabular-nums">
                {isLoading ? "—" : daysLeft}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-4">
                days remaining
              </div>
              <div className="h-2 bg-muted/60 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="text-[11px] text-muted-foreground tabular-nums">
                {streak} / 365 days
              </div>
            </>
          )}
        </div>

        {/* Why 365 days */}
        <div className="bg-card border border-border/50 rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-4">Why 365 days?</h3>
          <div className="space-y-3">
            {[
              {
                icon: "🏆",
                text: "Only committed earners can redeem — this keeps EcoPoints valuable for everyone.",
              },
              {
                icon: "🔥",
                text: "Miss a day? Recover your streak by watching an ad or spending 0.1 EcoPoints.",
              },
              {
                icon: "⚡",
                text: "Boost Premium users earn 2x faster — reach 365 days with more EcoPoints in wallet.",
              },
              {
                icon: "👥",
                text: "Earn EcoPoints from your team's earning. Referrals grow your balance passively.",
              },
            ].map((item, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-8 h-8 shrink-0 rounded-lg bg-muted/50 flex items-center justify-center text-base">
                  {item.icon}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed pt-1.5">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Keep mining CTA */}
        {!isUnlocked && (
          <button
            onClick={() => navigate("/home")}
            className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-base active:scale-[0.98] transition-transform touch-manipulation flex items-center justify-center gap-2"
          >
            Keep Earning
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </main>
    </div>
  );
};

export default Redeem;
