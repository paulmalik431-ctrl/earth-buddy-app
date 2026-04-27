import { memo, useEffect, useState } from "react";
import { Footprints, Sparkles, MapPin, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStepCounter } from "@/hooks/useStepCounter";
import { usePermissionGate } from "@/hooks/usePermissionGate";
import { PermissionSheet } from "@/components/permissions/PermissionSheet";

interface GreenActionsCardProps {
  onAwarded?: (amount: number) => void;
}

const SIZE = 72;
const STROKE = 6;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

export const GreenActionsCard = memo(({ onAwarded }: GreenActionsCardProps) => {
  const {
    steps, goal, gpsMeters, minGpsMeters, awarded, justAwarded,
    permissionState, requestPermission, acknowledgeAward,
  } = useStepCounter();

  const locationGate = usePermissionGate("location", () => {
    // After location is granted, also kick the device-motion permission on iOS
    requestPermission();
  });

  const handleEnableTracking = () => {
    // Always show the explanation card first
    locationGate.request();
  };

  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (justAwarded) {
      setCelebrate(true);
      onAwarded?.(0.2);
      try { navigator.vibrate?.([80, 40, 120]); } catch {}
      const t = setTimeout(() => {
        setCelebrate(false);
        acknowledgeAward();
      }, 3500);
      return () => clearTimeout(t);
    }
  }, [justAwarded, onAwarded, acknowledgeAward]);

  const pct = Math.min(100, (steps / goal) * 100);
  const offset = CIRC - (pct / 100) * CIRC;
  const gpsPct = Math.min(100, (gpsMeters / minGpsMeters) * 100);
  const gpsValid = gpsMeters >= minGpsMeters;
  const goalReached = steps >= goal;

  return (
    <>
      <div className="card-premium p-3 flex-shrink-0 relative overflow-hidden">
        <div className="flex items-center gap-3">
          {/* Progress ring */}
          <div className="relative flex-shrink-0" style={{ width: SIZE, height: SIZE }}>
            <svg width={SIZE} height={SIZE} className="-rotate-90">
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                strokeWidth={STROKE}
                className="stroke-muted/40 fill-none"
              />
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                strokeWidth={STROKE}
                strokeLinecap="round"
                className={cn(
                  "fill-none transition-all duration-500",
                  awarded ? "stroke-primary" : "stroke-primary/80"
                )}
                strokeDasharray={CIRC}
                strokeDashoffset={offset}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <Footprints className={cn("w-6 h-6", awarded ? "text-primary" : "text-foreground")} />
            </div>
          </div>

          {/* Stats */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                Green Actions
              </p>
              {awarded && (
                <span className="text-[9px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5" /> +0.2
                </span>
              )}
            </div>
            <p className="font-mono text-[15px] font-bold text-foreground tabular-nums leading-tight">
              {steps.toLocaleString()}
              <span className="text-[11px] text-muted-foreground font-semibold"> / {goal.toLocaleString()} steps</span>
            </p>
            <div className="flex items-center gap-1 mt-1">
              <MapPin className={cn("w-3 h-3 flex-shrink-0", gpsValid ? "text-primary" : "text-muted-foreground")} />
              <div className="flex-1 h-1 bg-muted/40 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all duration-500",
                    gpsValid ? "bg-primary" : "bg-muted-foreground/60"
                  )}
                  style={{ width: `${gpsPct}%` }}
                />
              </div>
              <span className="text-[9px] text-muted-foreground font-mono tabular-nums whitespace-nowrap">
                {Math.floor(gpsMeters)}/{minGpsMeters}m
              </span>
            </div>
          </div>
        </div>

        {/* Permission CTA — always show explanation card before native prompt */}
        {permissionState === "idle" && locationGate.status !== "granted" && (
          <button
            onClick={handleEnableTracking}
            className="mt-2 w-full text-[11px] font-semibold text-primary bg-primary/10 border border-primary/20 rounded-xl py-1.5 touch-manipulation active:scale-[0.98]"
          >
            Enable step tracking
          </button>
        )}
        {permissionState === "denied" && (
          <p className="mt-2 text-[10px] text-amber-500 text-center">
            Motion permission denied — enable in browser settings
          </p>
        )}
        {permissionState === "unsupported" && (
          <p className="mt-2 text-[10px] text-muted-foreground text-center">
            Step counter not supported on this device
          </p>
        )}
        {permissionState === "granted" && !awarded && goalReached && !gpsValid && (
          <p className="mt-2 text-[10px] text-amber-500 text-center">
            Walk {minGpsMeters - Math.floor(gpsMeters)}m more outdoors to verify
          </p>
        )}
      </div>

      {/* Celebration overlay */}
      {celebrate && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-background/70 backdrop-blur-sm animate-in fade-in" />
          <div className="relative bg-gradient-to-br from-primary/20 to-primary/5 border-2 border-primary rounded-3xl p-8 mx-6 text-center shadow-2xl animate-in zoom-in-50 duration-500">
            <div className="absolute -top-3 -right-3 animate-bounce">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <div className="absolute -top-3 -left-3 animate-bounce" style={{ animationDelay: "150ms" }}>
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <Footprints className="w-16 h-16 mx-auto text-primary mb-3 animate-pulse" />
            <p className="text-2xl font-bold text-foreground mb-1">5,000 Steps! 🎉</p>
            <p className="text-sm text-muted-foreground mb-3">Daily green action complete</p>
            <p className="text-3xl font-bold text-primary tabular-nums">+0.2 EcoPoints</p>
          </div>
        </div>
      )}

      <PermissionSheet
        kind="location"
        open={locationGate.isOpen}
        status={locationGate.status}
        isAsking={locationGate.isAsking}
        onAllow={locationGate.allow}
        onSnooze={locationGate.snooze}
        onDismiss={locationGate.dismiss}
      />
    </>
  );
});
GreenActionsCard.displayName = "GreenActionsCard";
