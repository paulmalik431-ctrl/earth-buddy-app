import { memo, useState, lazy, Suspense } from "react";
import { Bus, Footprints, Car, MapPin, Play, Square, Sparkles, X, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGreenJourney, type JourneyClassification } from "@/hooks/useGreenJourney";
import { usePermissionGate } from "@/hooks/usePermissionGate";
import { PermissionSheet } from "@/components/permissions/PermissionSheet";

const GreenJourneyMap = lazy(() => import("./GreenJourneyMap").then((m) => ({ default: m.GreenJourneyMap })));

interface GreenJourneyCardProps {
  onAwarded?: (amount: number) => void;
}

const classificationMeta: Record<JourneyClassification, { label: string; icon: any; tone: string }> = {
  in_progress: { label: "Tracking…", icon: MapPin, tone: "text-foreground" },
  public_transport: { label: "Public Transport", icon: Bus, tone: "text-primary" },
  walking: { label: "Walking", icon: Footprints, tone: "text-primary" },
  private_vehicle: { label: "Private Vehicle", icon: Car, tone: "text-amber-500" },
  unverified: { label: "Unverified Journey", icon: MapPin, tone: "text-muted-foreground" },
};

const formatDuration = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
};

export const GreenJourneyCard = memo(({ onAwarded }: GreenJourneyCardProps) => {
  const {
    isTracking, elapsedMs, distanceMeters, currentSpeedKmh, route,
    permissionState, lastResult, error,
    start, stop, clearResult,
  } = useGreenJourney();

  const [showResult, setShowResult] = useState(false);

  const handleStop = async () => {
    const result = await stop();
    if (result) {
      setShowResult(true);
      if (result.ecoin_awarded > 0) onAwarded?.(result.ecoin_awarded);
      try { navigator.vibrate?.(60); } catch {}
    }
  };

  const startJourney = async () => {
    setShowResult(false);
    await start();
  };

  const locationGate = usePermissionGate("location", () => {
    void startJourney();
  });

  const handleStart = () => {
    // Always show explanation card before triggering native prompt
    void locationGate.request();
  };

  const km = (distanceMeters / 1000).toFixed(2);

  return (
    <>
      <div className="card-premium p-3 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
            isTracking ? "bg-primary/15" : "bg-muted/40"
          )}>
            <Bus className={cn("w-6 h-6", isTracking ? "text-primary" : "text-foreground")} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                Green Journey
              </p>
              {isTracking && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-primary/10 border border-primary/20">
                  <span className="relative flex w-1.5 h-1.5">
                    <span className="absolute inset-0 rounded-full bg-primary animate-ping opacity-75" />
                    <span className="relative rounded-full w-1.5 h-1.5 bg-primary" />
                  </span>
                  <span className="text-[9px] font-bold text-primary">LIVE</span>
                </span>
              )}
            </div>
            {isTracking ? (
              <div className="flex items-baseline gap-2">
                <p className="font-mono text-[15px] font-bold text-foreground tabular-nums leading-tight">
                  {km}<span className="text-[11px] text-muted-foreground font-semibold"> km</span>
                </p>
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {formatDuration(elapsedMs)}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums inline-flex items-center gap-0.5">
                  <Gauge className="w-3 h-3" /> {currentSpeedKmh.toFixed(0)} km/h
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground leading-tight">
                Public transport ≥5km earns 2x bonus
              </p>
            )}
          </div>

          {isTracking ? (
            <button
              onClick={handleStop}
              className="flex items-center gap-1 px-3 h-9 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-xs font-semibold touch-manipulation active:scale-[0.97] transition-all"
            >
              <Square className="w-3.5 h-3.5 fill-current" /> Stop
            </button>
          ) : (
            <button
              onClick={handleStart}
              className="flex items-center gap-1 px-3 h-9 rounded-xl bg-primary/15 border border-primary/30 text-primary text-xs font-semibold touch-manipulation active:scale-[0.97] transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Start
            </button>
          )}
        </div>

        {permissionState === "denied" && (
          <p className="mt-2 text-[10px] text-amber-500 text-center">
            Location permission denied — enable in browser settings
          </p>
        )}
        {permissionState === "unsupported" && (
          <p className="mt-2 text-[10px] text-muted-foreground text-center">
            Geolocation not supported on this device
          </p>
        )}
        {error && !isTracking && (
          <p className="mt-2 text-[10px] text-destructive text-center">{error}</p>
        )}
      </div>

      {/* Result modal */}
      {showResult && lastResult && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                {(() => {
                  const meta = classificationMeta[lastResult.classification] ?? classificationMeta.unverified;
                  const Icon = meta.icon;
                  return (
                    <>
                      <Icon className={cn("w-5 h-5", meta.tone)} />
                      <p className={cn("text-sm font-bold", meta.tone)}>{meta.label}</p>
                    </>
                  );
                })()}
              </div>
              <button
                onClick={() => { setShowResult(false); clearResult(); }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground touch-manipulation active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {lastResult.route.length > 0 ? (
              <Suspense fallback={<div className="h-[220px] bg-muted/30 animate-pulse" />}>
                <GreenJourneyMap route={lastResult.route} className="h-[220px] w-full" />
              </Suspense>
            ) : (
              <div className="h-[220px] bg-muted/30 flex items-center justify-center">
                <p className="text-xs text-muted-foreground">No route recorded</p>
              </div>
            )}

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Distance</p>
                  <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                    {(lastResult.distance_meters / 1000).toFixed(2)} km
                  </p>
                </div>
                <div className="text-center border-x border-border/50">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Avg Speed</p>
                  <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                    {lastResult.avg_speed_kmh.toFixed(0)} km/h
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Duration</p>
                  <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                    {formatDuration(lastResult.duration_seconds * 1000)}
                  </p>
                </div>
              </div>

              <div className={cn(
                "rounded-2xl p-4 text-center border",
                lastResult.ecoin_awarded > 0
                  ? "bg-primary/10 border-primary/30"
                  : "bg-muted/30 border-border/50"
              )}>
                {lastResult.ecoin_awarded > 0 ? (
                  <>
                    <div className="inline-flex items-center gap-1 mb-1">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <p className="text-[10px] uppercase tracking-wider text-primary font-bold">Verified Reward</p>
                    </div>
                    <p className="font-mono text-3xl font-bold text-primary tabular-nums">
                      +{lastResult.ecoin_awarded.toFixed(2)} EcoPoints
                    </p>
                    {lastResult.multiplier > 1 && (
                      <p className="text-[11px] text-primary font-semibold mt-1">
                        {lastResult.multiplier}x earning bonus active today ⚡
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-foreground mb-1">No reward this trip</p>
                    <p className="text-[11px] text-muted-foreground">
                      {lastResult.classification === "private_vehicle"
                        ? "Private vehicle journeys aren't eligible"
                        : lastResult.classification === "unverified"
                        ? "Try a longer journey on public transport (≥5km)"
                        : "Already awarded today — try again tomorrow"}
                    </p>
                  </>
                )}
              </div>

              <button
                onClick={() => { setShowResult(false); clearResult(); }}
                className="w-full h-11 rounded-2xl bg-muted/50 border border-border/50 text-foreground text-sm font-semibold touch-manipulation active:scale-[0.97]"
              >
                Done
              </button>
            </div>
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
GreenJourneyCard.displayName = "GreenJourneyCard";
