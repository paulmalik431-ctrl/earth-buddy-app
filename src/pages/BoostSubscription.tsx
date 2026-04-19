import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Zap, Crown, Shield, Trophy,
  Bell, BarChart3, MessageCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useBoostSubscription } from "@/hooks/useBoostSubscription";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const PERKS = [
  {
    icon: Zap,
    title: "2x Mining Speed",
    desc: "Earn 2 ECOIN/day instead of 1",
    highlight: true,
  },
  {
    icon: Shield,
    title: "No Mining Ads",
    desc: "Mine without interstitial ads",
    highlight: true,
  },
  {
    icon: Crown,
    title: "Monthly Streak Shield",
    desc: "1 free streak recovery per month",
    highlight: false,
  },
  {
    icon: Trophy,
    title: "Early Redemption Access",
    desc: "First to access the redemption marketplace",
    highlight: false,
  },
  {
    icon: Bell,
    title: "Streak Risk Alerts",
    desc: "Get notified before your streak breaks",
    highlight: false,
  },
  {
    icon: BarChart3,
    title: "Mining Stats",
    desc: "Detailed earnings analytics & history",
    highlight: false,
  },
];

const BoostSubscription = () => {
  const navigate = useNavigate();
  const { isActive, daysRemaining, cancel } = useBoostSubscription();

  const handleCancel = async () => {
    const ok = await cancel();
    if (ok) toast.success("Auto-renew disabled.");
    else toast.error("Failed to update. Try again.");
  };

  const handleSubscribe = () => {
    const msg = encodeURIComponent(
      "Hi, I'd like to activate Eco App Boost Premium ($9.99/month). My account email is: "
    );
    window.open(`https://wa.me/+254700000000?text=${msg}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-2 px-4 h-14">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold flex-1">Boost Premium</h1>
          <Crown className="w-5 h-5 text-amber-500" />
        </div>
      </header>

      <main className="px-4 py-4 space-y-4">
        {/* Price / Status card */}
        {isActive ? (
          <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/15 to-yellow-500/5 p-6 text-center">
            <Crown className="w-10 h-10 text-amber-500 mx-auto mb-2" />
            <h2 className="text-xl font-bold mb-1">Boost Active ⚡</h2>
            <p className="text-sm text-muted-foreground mb-4">
              {daysRemaining} days remaining
            </p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-xl bg-background/40 border border-border/40 p-3">
                <div className="text-2xl font-bold text-amber-500">2x</div>
                <div className="text-[11px] text-muted-foreground uppercase tracking-wider">
                  Mining Speed
                </div>
              </div>
              <div className="rounded-xl bg-background/40 border border-border/40 p-3">
                <div className="text-2xl font-bold text-amber-500">0</div>
                <div className="text-[11px] text-muted-foreground uppercase tracking-wider">
                  Mining Ads
                </div>
              </div>
            </div>
            <Button
              onClick={handleCancel}
              variant="outline"
              className="w-full h-11"
            >
              Cancel Auto-Renew
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/15 to-yellow-500/5 p-6 text-center">
            <Crown className="w-10 h-10 text-amber-500 mx-auto mb-2" />
            <div className="flex items-baseline justify-center gap-1 mb-1">
              <span className="text-4xl font-bold tracking-tight">$9.99</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Double your ECOIN. Mine without interruption.
            </p>
            <Button
              onClick={handleSubscribe}
              className="w-full h-12 bg-amber-500 hover:bg-amber-600 text-black font-bold gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Subscribe via WhatsApp
            </Button>
            <p className="text-[11px] text-muted-foreground mt-2">
              Activated within 24 hours after payment confirmation
            </p>
          </div>
        )}

        {/* Perks grid */}
        <div className="grid grid-cols-2 gap-3">
          {PERKS.map((perk) => (
            <div
              key={perk.title}
              className={cn(
                "rounded-xl border p-4",
                perk.highlight
                  ? "border-amber-500/30 bg-amber-500/5"
                  : "border-border/50 bg-card"
              )}
            >
              <perk.icon
                className={cn(
                  "w-5 h-5 mb-2",
                  perk.highlight ? "text-amber-500" : "text-primary"
                )}
              />
              <div className="text-sm font-bold mb-1 leading-tight">
                {perk.title}
              </div>
              <div className="text-[11px] text-muted-foreground leading-snug">
                {perk.desc}
              </div>
            </div>
          ))}
        </div>

        {/* Comparison */}
        <Card className="border-border/50">
          <CardContent className="p-5">
            <h3 className="text-sm font-bold mb-3">Mining Comparison</h3>
            <div className="space-y-2">
              {[
                {
                  label: "Free",
                  rate: "1 ECOIN/day",
                  days: "365 days to redeem",
                  highlight: false,
                },
                {
                  label: "Boost",
                  rate: "2 ECOIN/day",
                  days: "Reach 365 with 2x balance",
                  highlight: true,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className={cn(
                    "flex items-center justify-between rounded-xl p-3 border",
                    row.highlight
                      ? "border-amber-500/30 bg-amber-500/5"
                      : "border-border/40 bg-muted/20"
                  )}
                >
                  <div>
                    <div className="text-sm font-bold">{row.label}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {row.days}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "text-sm font-bold",
                      row.highlight ? "text-amber-500" : "text-foreground"
                    )}
                  >
                    {row.rate}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default BoostSubscription;
