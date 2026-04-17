import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";
import { Zap, Crown, Play, CheckCircle, Clock, TrendingUp } from "lucide-react";
import { admobService } from "@/services/admobService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface SpeedTierModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentRate: number;
  onBoostActivated?: () => void;
}

export const SpeedTierModal = ({
  open,
  onOpenChange,
  currentRate,
  onBoostActivated,
}: SpeedTierModalProps) => {
  const [adState, setAdState] = useState<
    "idle" | "loading" | "success" | "cooldown"
  >("idle");
  const [cooldownHours, setCooldownHours] = useState(0);
  const [boostMinutes, setBoostMinutes] = useState(0);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Reset state when sheet closes
  useEffect(() => {
    if (!open) {
      setTimeout(() => setAdState("idle"), 300);
    }
  }, [open]);

  const handleWatchAd = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to boost your mining.",
          variant: "destructive",
        });
        return;
      }

      setAdState("loading");

      // Show the interstitial ad
      await admobService.showInterstitialAd();

      // Call server to validate and grant boost
      const { data, error } = await supabase.functions.invoke(
        "process-ad-reward",
        { body: { action: "watch_ad" } }
      );

      // Check for server-enforced cooldown (429)
      const cooldown =
        (data as any)?.cooldown ?? (error as any)?.context?.cooldown;
      const isCooldown = cooldown?.active === true;

      if (isCooldown) {
        const hours = Math.ceil((cooldown.remainingSeconds ?? 0) / 3600);
        setCooldownHours(hours);
        setAdState("cooldown");
        return;
      }

      if (error || (data as any)?.success === false) {
        throw new Error(
          (error as any)?.message || (data as any)?.error || "Reward failed"
        );
      }

      // Success — show what the user earned
      const minutes = (data as any)?.boost?.durationMinutes ?? 60;
      setBoostMinutes(minutes);
      setAdState("success");

      // Notify parent to refetch boost multiplier
      onBoostActivated?.();
    } catch (err: any) {
      console.error("[SpeedTierModal]", err);
      toast({
        title: "Ad could not be shown",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
      setAdState("idle");
    }
  };

  const boostedRate = currentRate * 2;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Boost Mining Speed
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4 mt-4">
          {/* Current rate info */}
          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-muted/50 border border-border/50">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Current rate
            </span>
            <span className="font-mono text-sm font-bold text-foreground tabular-nums">
              {currentRate.toFixed(6)}/hr
            </span>
          </div>

          {/* ── Free Boost via Ad ── */}
          {adState === "idle" && (
            <button
              onClick={handleWatchAd}
              className="w-full p-4 rounded-2xl bg-primary/10 border border-primary/30
                         hover:bg-primary/15 active:scale-[0.98] transition-all
                         touch-manipulation text-left"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                  <Play className="w-5 h-5 text-primary" fill="currentColor" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-foreground text-sm">
                      Watch Ad — Get 2x Boost
                    </span>
                    <span className="text-[10px] font-bold text-primary bg-primary/20 px-2 py-0.5 rounded-full">
                      FREE
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Boosts your rate from{" "}
                    <span className="font-mono text-foreground">{currentRate.toFixed(4)}</span>
                    {" "}→{" "}
                    <span className="font-mono text-primary font-semibold">
                      {boostedRate.toFixed(4)}
                    </span>
                    /hr for 1 hour
                  </p>
                </div>
              </div>
            </button>
          )}

          {adState === "loading" && (
            <div className="p-6 rounded-2xl bg-primary/10 border border-primary/30 text-center">
              <div className="flex justify-center mb-3">
                <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
              <p className="font-bold text-foreground text-sm mb-1">Loading Ad...</p>
              <p className="text-xs text-muted-foreground">
                Please wait — your boost is on the way
              </p>
            </div>
          )}

          {adState === "success" && (
            <div className="p-5 rounded-2xl bg-green-500/10 border border-green-500/30 text-center space-y-3">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto" strokeWidth={2.5} />
              <div>
                <p className="font-bold text-foreground text-base mb-1">
                  2x Boost Activated! ⚡
                </p>
                <p className="text-sm text-muted-foreground mb-2">
                  Your mining rate is now{" "}
                  <span className="font-mono font-bold text-green-500">
                    {boostedRate.toFixed(6)}/hr
                  </span>
                </p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/15 text-green-500 text-xs font-semibold">
                  <Clock className="w-3 h-3" />
                  Active for {boostMinutes >= 60
                    ? `${Math.round(boostMinutes / 60)} hour${boostMinutes >= 120 ? "s" : ""}`
                    : `${boostMinutes} minutes`}
                </div>
              </div>
              <button
                onClick={() => onOpenChange(false)}
                className="w-full py-3 rounded-xl bg-green-500 text-white font-bold
                           active:scale-[0.98] transition-transform touch-manipulation"
              >
                Start Mining with Boost
              </button>
            </div>
          )}

          {adState === "cooldown" && (
            <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-2">
              <Clock className="w-10 h-10 text-amber-500 mx-auto" />
              <p className="font-bold text-foreground text-sm">Ad boost on cooldown</p>
              <p className="text-xs text-muted-foreground">
                You can watch another ad in{" "}
                <span className="font-bold text-amber-500">{cooldownHours}h</span>
              </p>
              <p className="text-[11px] text-muted-foreground pt-2 border-t border-amber-500/20">
                Subscribe to remove ads and get permanent 2x speed
              </p>
            </div>
          )}

          {/* Divider */}
          <div className="flex items-center gap-3 py-1">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">OR</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* ── Premium Subscription ── */}
          <button
            onClick={() => {
              onOpenChange(false);
              navigate("/boost");
            }}
            className="w-full p-4 rounded-2xl bg-gradient-to-r from-yellow-500/10
                       to-amber-500/10 border border-yellow-500/30
                       hover:from-yellow-500/20 hover:to-amber-500/20
                       active:scale-[0.98] transition-all touch-manipulation text-left"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-yellow-500/20 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-yellow-500" fill="currentColor" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-foreground text-sm">
                    Boost Premium
                  </span>
                  <span className="text-[10px] font-bold text-yellow-500 bg-yellow-500/20 px-2 py-0.5 rounded-full">
                    $100/mo
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Permanent 2x speed · No ads · Zero fees · +0.5 streak bonus/day
                </p>
              </div>
              <TrendingUp className="w-4 h-4 text-yellow-500 shrink-0 mt-1" />
            </div>
          </button>

          <p className="text-[11px] text-center text-muted-foreground pt-1">
            Ad boosts reset every 4 hours. Premium is always-on.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
};
