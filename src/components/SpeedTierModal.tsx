import { useState, useEffect, useRef } from "react";
import { Sheet, SheetContent } from "./ui/sheet";
import { Zap, Crown, Play, Lock, Clock } from "lucide-react";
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

const COOLDOWN_KEY = "boost_cooldown_until";

const formatCooldown = (seconds: number) => {
  if (seconds <= 0) return "0m";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

export const SpeedTierModal = ({
  open,
  onOpenChange,
  currentRate,
  onBoostActivated,
}: SpeedTierModalProps) => {
  const [adState, setAdState] = useState<"idle" | "loading" | "success">("idle");
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [boostMinutes, setBoostMinutes] = useState(30);
  const [flashGreen, setFlashGreen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const autoCloseRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate cooldown from localStorage on open
  useEffect(() => {
    if (!open) return;
    const stored = localStorage.getItem(COOLDOWN_KEY);
    if (stored) {
      const until = parseInt(stored, 10);
      const remaining = Math.max(0, Math.floor((until - Date.now()) / 1000));
      setCooldownRemaining(remaining);
      if (remaining === 0) localStorage.removeItem(COOLDOWN_KEY);
    } else {
      setCooldownRemaining(0);
    }
  }, [open]);

  // Live countdown tick
  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const interval = setInterval(() => {
      setCooldownRemaining((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          localStorage.removeItem(COOLDOWN_KEY);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownRemaining]);

  // Reset state when sheet closes
  useEffect(() => {
    if (!open) {
      setTimeout(() => {
        setAdState("idle");
        setFlashGreen(false);
      }, 300);
      if (autoCloseRef.current) {
        clearTimeout(autoCloseRef.current);
        autoCloseRef.current = null;
      }
    }
  }, [open]);

  const onCooldown = cooldownRemaining > 0;

  const handleWatchAd = async () => {
    if (onCooldown || adState === "loading") return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to boost your earning.",
          variant: "destructive",
        });
        return;
      }

      setAdState("loading");

      await admobService.showInterstitialAd();

      const { data, error } = await supabase.functions.invoke(
        "process-ad-reward",
        { body: { action: "watch_ad" } }
      );

      const cooldown =
        (data as any)?.cooldown ?? (error as any)?.context?.cooldown;
      const isCooldown = cooldown?.active === true;

      if (isCooldown) {
        const remainingSeconds = cooldown.remainingSeconds ?? 0;
        const until = Date.now() + remainingSeconds * 1000;
        localStorage.setItem(COOLDOWN_KEY, String(until));
        setCooldownRemaining(remainingSeconds);
        setAdState("idle");
        return;
      }

      if (error || (data as any)?.success === false) {
        throw new Error(
          (error as any)?.message || (data as any)?.error || "Reward failed"
        );
      }

      const minutes = (data as any)?.boost?.durationMinutes ?? 30;
      setBoostMinutes(minutes);

      // Persist cooldown locally (default 4h if server didn't echo back)
      const cooldownSeconds = (data as any)?.boost?.cooldownSeconds ?? 4 * 3600;
      const until = Date.now() + cooldownSeconds * 1000;
      localStorage.setItem(COOLDOWN_KEY, String(until));
      setCooldownRemaining(cooldownSeconds);

      // Flash green then show success
      setFlashGreen(true);
      setTimeout(() => setFlashGreen(false), 600);
      setAdState("success");

      onBoostActivated?.();

      // Auto-close after 3s
      autoCloseRef.current = setTimeout(() => {
        onOpenChange(false);
      }, 3000);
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

  const boostedRate = currentRate * 1.1;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className={cn(
          "rounded-t-3xl max-h-[90vh] overflow-y-auto p-0 border-0 transition-colors duration-500",
          flashGreen ? "bg-green-500/20" : "bg-background"
        )}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-12 h-1.5 rounded-full bg-muted-foreground/30" />
        </div>

        {adState === "success" ? (
          /* ── SUCCESS STATE ── */
          <div className="px-6 py-8 text-center space-y-5 animate-in fade-in zoom-in-95 duration-300">
            <div className="text-7xl animate-bounce">⚡</div>
            <div>
              <h2 className="text-3xl font-extrabold text-green-500 mb-2">
                Boost Active!
              </h2>
              <p className="text-base text-muted-foreground">
                <span className="font-mono font-bold text-foreground">
                  +10% active • New rate: {boostedRate.toFixed(6)}/hr
                </span>
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Boost lasts 30 minutes then resets automatically
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/30">
              <Clock className="w-4 h-4 text-green-500" />
              <span className="text-sm font-semibold text-green-500">
                Active for {boostMinutes} minutes
              </span>
            </div>

            <button
              onClick={() => {
                if (autoCloseRef.current) clearTimeout(autoCloseRef.current);
                onOpenChange(false);
              }}
              className="w-full py-4 rounded-2xl bg-green-500 text-white font-bold text-base
                         active:scale-[0.98] transition-transform touch-manipulation
                         shadow-lg shadow-green-500/30"
            >
              Start Earning
            </button>
            <p className="text-xs text-muted-foreground">Auto-closing in 3s…</p>
          </div>
        ) : (
          /* ── DEFAULT / LOADING / COOLDOWN STATE ── */
          <div className="px-5 pb-6 pt-2 space-y-5">
            {/* Title */}
            <h2 className="text-2xl font-extrabold text-center text-foreground">
              ⚡ Boost Your Earning
            </h2>

            {/* Current rate pill */}
            <div className="flex justify-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/60 border border-border/50">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Current
                </span>
                <span className="font-mono text-xs font-bold text-foreground tabular-nums">
                  {currentRate.toFixed(4)}/hr
                </span>
              </div>
            </div>

            {/* Two-card grid */}
            <div className="grid grid-cols-2 gap-3">
              {/* ── LEFT: Free Boost ── */}
              <button
                onClick={handleWatchAd}
                disabled={onCooldown || adState === "loading"}
                className={cn(
                  "relative rounded-2xl p-4 text-left transition-all touch-manipulation",
                  "bg-gradient-to-br from-green-500/10 to-emerald-500/5",
                  "border-2 min-h-[180px] flex flex-col",
                  onCooldown
                    ? "border-muted opacity-60"
                    : adState === "loading"
                    ? "border-green-500/50"
                    : "border-green-500/40 active:scale-[0.97] hover:border-green-500/70"
                )}
              >
                {adState === "loading" ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 border-[3px] border-green-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm font-semibold text-foreground">
                      Loading ad…
                    </p>
                    <p className="text-[11px] text-muted-foreground text-center">
                      Don't close
                    </p>
                  </div>
                ) : onCooldown ? (
                  <>
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                      <Lock className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <p className="font-bold text-foreground text-sm mb-1">
                      Watch Ad
                    </p>
                    <p className="text-xs text-muted-foreground mb-auto">
                      On cooldown
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/80">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <span className="text-[11px] font-mono font-semibold text-muted-foreground tabular-nums">
                        Next in {formatCooldown(cooldownRemaining)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                        <Play
                          className="w-6 h-6 text-green-500"
                          fill="currentColor"
                        />
                      </div>
                      <span className="text-[10px] font-extrabold text-green-600 dark:text-green-400 bg-green-500/20 px-2 py-0.5 rounded-full">
                        FREE
                      </span>
                    </div>
                    <p className="font-bold text-foreground text-sm mb-1">
                      Watch Ad
                    </p>
                    <p className="text-lg font-extrabold text-green-500 leading-tight mb-1">
                      +10%
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-auto">
                      for 30 min
                    </p>
                  </>
                )}
              </button>

              {/* ── RIGHT: Premium ── */}
              <button
                onClick={() => {
                  onOpenChange(false);
                  navigate("/boost");
                }}
                className="relative rounded-2xl p-4 text-left transition-all touch-manipulation
                           bg-gradient-to-br from-amber-500/15 to-yellow-500/5
                           border-2 border-amber-500/40 min-h-[180px] flex flex-col
                           active:scale-[0.97] hover:border-amber-500/70"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <Crown
                      className="w-6 h-6 text-amber-500"
                      fill="currentColor"
                    />
                  </div>
                  <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded-full">
                    BEST
                  </span>
                </div>
                <p className="font-bold text-foreground text-sm mb-1">
                  Go Premium
                </p>
                <p className="text-lg font-extrabold text-amber-500 leading-tight mb-1">
                  From $50/mo
                </p>
                <p className="text-[11px] text-muted-foreground mt-auto">
                  Choose Boost, Pro or Elite — from $50/mo
                </p>
              </button>
            </div>

            {/* Premium banner below */}
            <button
              onClick={() => {
                onOpenChange(false);
                navigate("/boost");
              }}
              className="w-full p-4 rounded-2xl text-left touch-manipulation
                         bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/10
                         border border-amber-500/30 active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3">
                <Zap className="w-5 h-5 text-amber-500 shrink-0" fill="currentColor" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-foreground text-sm">
                    Premium = No Ads + 2x Forever
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Permanent boost · Zero fees · +0.5 streak bonus/day
                  </p>
                </div>
              </div>
            </button>

            <p className="text-[11px] text-center text-muted-foreground">
              Ad boosts reset every 4 hours. Premium is always-on.
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
