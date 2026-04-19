import { useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, CheckCircle2, ChevronRight, Coins } from "lucide-react";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const REDEMPTION_OPTIONS = [
  {
    id: "fuel",
    icon: "⛽",
    title: "Fuel Discount",
    desc: "Save on petrol & diesel at partner stations",
    rate: "100 ECOIN = 10% discount voucher",
  },
  {
    id: "airtime",
    icon: "📱",
    title: "Mobile Airtime",
    desc: "Top up airtime on any network",
    rate: "10 ECOIN = $1 airtime",
  },
  {
    id: "data",
    icon: "🌐",
    title: "Data Bundles",
    desc: "Buy internet data for your phone",
    rate: "15 ECOIN = 1GB data",
  },
  {
    id: "shopping",
    icon: "🛒",
    title: "Shopping Vouchers",
    desc: "Redeem at partner supermarkets & stores",
    rate: "50 ECOIN = $5 voucher",
  },
];

const Redeem = () => {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [notified, setNotified] = useState(false);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from("eco_balances")
      .select("balance_points")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        setBalance(Number(data?.balance_points) || 0);
        setIsLoading(false);
      });
  }, [userId]);

  const handleNotifyMe = () => {
    if (notified) return;
    setNotified(true);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/50 px-4 py-3 safe-top">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation active:scale-[0.97] transition"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Redeem ECOIN</h1>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-5 space-y-5">
        {/* Balance */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card">
          <CardContent className="p-6 text-center">
            <Coins className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
              Available to Redeem
            </p>
            <p className="text-4xl font-bold tabular-nums tracking-tight text-foreground">
              {isLoading ? "—" : balance.toFixed(4)}
              <span className="text-base text-muted-foreground ml-2 font-medium">ECOIN</span>
            </p>
            <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
              Keep mining daily to grow your balance before redemption launches.
            </p>
          </CardContent>
        </Card>

        {/* Launch notice */}
        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="p-4 flex gap-3">
            <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-foreground text-sm">
                Redemption launching Q3 2026
              </p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Partners are being onboarded across Kenya, Nigeria, Ghana, South Africa and Tanzania. Get notified when your country goes live.
              </p>
              <Button
                onClick={handleNotifyMe}
                disabled={notified}
                size="sm"
                variant="outline"
                className="mt-3 h-8 text-xs border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
              >
                {notified ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                    You'll be notified!
                  </>
                ) : (
                  <>Notify me when live →</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Options */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-1">
            Coming soon
          </p>
          <div className="space-y-2">
            {REDEMPTION_OPTIONS.map((opt) => (
              <Card key={opt.id} className="border-border/40">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center text-2xl shrink-0">
                    {opt.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {opt.title}
                      </p>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                        Soon
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                      {opt.desc}
                    </p>
                    <p className="text-xs text-primary font-medium mt-1">
                      {opt.rate}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* How it will work */}
        <Card className="border-border/40">
          <CardContent className="p-5">
            <p className="text-sm font-semibold text-foreground mb-4">
              How redemption will work
            </p>
            <div className="space-y-3">
              {[
                "Select a redemption category",
                "Enter amount and confirm",
                "ECOIN deducted from your wallet",
                "Voucher code sent instantly",
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </div>
                  <p className="text-sm text-foreground">{step}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Redeem;
