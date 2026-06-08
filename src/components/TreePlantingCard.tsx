import { memo, useState, useRef, lazy, Suspense, useCallback } from "react";
import { TreePine, MapPin, Camera, X, Sparkles, Clock, CheckCircle2, Upload, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTreePlanting, type PlantedTree } from "@/hooks/useTreePlanting";
import { usePermissionGate, wasGranted } from "@/hooks/usePermissionGate";
import { PermissionSheet } from "@/components/permissions/PermissionSheet";
import { useToast } from "@/hooks/use-toast";

const MyForestMap = lazy(() => import("./MyForestMap").then((m) => ({ default: m.MyForestMap })));

interface TreePlantingCardProps {
  onAwarded?: (amount: number) => void;
}

type Step = "idle" | "locating" | "captured" | "uploading" | "done";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

const daysUntil = (iso: string) => {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
};

export const TreePlantingCard = memo(({ onAwarded }: TreePlantingCardProps) => {
  const { trees, loading, submitting, error, captureLocation, submitPlanting, submitFollowup, pendingCount: queuedUploads } = useTreePlanting();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [showForest, setShowForest] = useState(false);
  const [step, setStep] = useState<Step>("idle");
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [awardedAmount, setAwardedAmount] = useState(0);
  const [followupTarget, setFollowupTarget] = useState<PlantedTree | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const followupInputRef = useRef<HTMLInputElement>(null);

  const verifiedCount = trees.filter((t) => t.status === "verified").length;
  const pendingCount = trees.filter((t) => t.status === "pending").length;
  const totalEarned = trees.reduce((s, t) => s + Number(t.ecoin_awarded), 0);

  const reset = useCallback(() => {
    setStep("idle");
    setCoords(null);
    setStepError(null);
    setAwardedAmount(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleCloseModal = () => {
    setOpen(false);
    reset();
  };

  const captureLocationFlow = async () => {
    setStepError(null);
    setStep("locating");
    try {
      const c = await captureLocation();
      setCoords(c);
      setStep("captured");
    } catch (e: any) {
      setStepError(e?.message ?? "Could not capture location");
      setStep("idle");
    }
  };

  const locationGate = usePermissionGate("location", () => {
    void captureLocationFlow();
  });

  const cameraGate = usePermissionGate("camera", () => {
    toast({ description: "Camera access granted — tap the button to take your photo." });
  });

  const handleCaptureLocation = () => {
    // Show explanation card before triggering native location prompt
    void locationGate.request();
  };

  const handlePhotoSelected = async (file: File) => {
    if (!coords) return;
    setStepError(null);
    setStep("uploading");
    try {
      const result = await submitPlanting(coords.lat, coords.lng, file);
      setAwardedAmount(Number(result.ecoin_awarded));
      onAwarded?.(Number(result.ecoin_awarded));
      try { navigator.vibrate?.([60, 30, 80]); } catch {}
      setStep("done");
    } catch (e: any) {
      setStepError(e?.message ?? "Upload failed");
      setStep("captured");
    }
  };

  const handleFollowupPhoto = async (file: File) => {
    if (!followupTarget) return;
    try {
      const result = await submitFollowup(followupTarget.id, file);
      onAwarded?.(Number(result.ecoin_awarded));
      try { navigator.vibrate?.([80, 40, 120]); } catch {}
      setFollowupTarget(null);
    } catch {
      // error surfaced via hook
    }
  };

  return (
    <>
      <div className="card-premium p-3 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-primary/15">
            <TreePine className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                Plant a Tree
              </p>
              {(pendingCount + queuedUploads) > 0 && (
                <span className="text-[9px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-full">
                  {pendingCount + queuedUploads} pending
                </span>
              )}
            </div>
            <p className="font-mono text-[15px] font-bold text-foreground tabular-nums leading-tight">
              {trees.length} <span className="text-[11px] text-muted-foreground font-semibold">trees · {totalEarned.toFixed(0)} EcoPoints</span>
            </p>
            <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">
              100 EcoPoints now · 400 EcoPoints after 30-day check-in
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => setOpen(true)}
              className="px-3 h-9 rounded-xl bg-primary text-primary-foreground text-xs font-bold touch-manipulation active:scale-[0.97] transition-all inline-flex items-center gap-1"
            >
              <TreePine className="w-3.5 h-3.5" /> Plant
            </button>
            {trees.length > 0 && (
              <button
                onClick={() => setShowForest(true)}
                className="px-3 h-7 rounded-lg bg-muted/40 border border-border/50 text-foreground text-[10px] font-semibold touch-manipulation active:scale-[0.97] inline-flex items-center justify-center gap-1"
              >
                <MapPin className="w-3 h-3" /> Forest
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Plant a Tree modal */}
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <TreePine className="w-5 h-5 text-primary" />
                <p className="text-sm font-bold text-foreground">
                  {step === "done" ? "Tree Planted!" : "Plant a Tree"}
                </p>
              </div>
              <button
                onClick={handleCloseModal}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground touch-manipulation active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Step indicator */}
              {step !== "done" && (
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "flex-1 h-1 rounded-full transition-colors",
                    coords ? "bg-primary" : "bg-primary/30"
                  )} />
                  <div className={cn(
                    "flex-1 h-1 rounded-full transition-colors",
                    step === "uploading" ? "bg-primary" : "bg-muted/40"
                  )} />
                </div>
              )}

              {/* Step 1: capture location */}
              {step === "idle" && (
                <div className="space-y-3">
                  <div className="text-center py-4">
                    <MapPin className="w-12 h-12 mx-auto text-primary mb-2" />
                    <p className="text-sm font-semibold text-foreground mb-1">Step 1 — Record Location</p>
                    <p className="text-xs text-muted-foreground">
                      Stand next to the tree you just planted and tap below to capture exact GPS coordinates.
                    </p>
                  </div>
                  <button
                    onClick={handleCaptureLocation}
                    className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-bold text-sm touch-manipulation active:scale-[0.98] inline-flex items-center justify-center gap-2"
                  >
                    <MapPin className="w-4 h-4" /> Record Planting Location
                  </button>
                  {stepError && <p className="text-xs text-destructive text-center">{stepError}</p>}
                </div>
              )}

              {step === "locating" && (
                <div className="text-center py-8">
                  <Loader2 className="w-10 h-10 mx-auto text-primary animate-spin mb-3" />
                  <p className="text-sm font-semibold text-foreground">Capturing location…</p>
                  <p className="text-xs text-muted-foreground mt-1">Please allow GPS access</p>
                </div>
              )}

              {/* Step 2: upload photo */}
              {(step === "captured" || step === "uploading") && coords && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-primary/10 border border-primary/20 p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      <p className="text-[10px] uppercase tracking-wider text-primary font-bold">Location Captured</p>
                    </div>
                    <p className="font-mono text-xs text-foreground tabular-nums">
                      {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Accuracy: ±{Math.round(coords.accuracy)}m
                    </p>
                  </div>

                  <div className="text-center py-2">
                    <Camera className="w-12 h-12 mx-auto text-primary mb-2" />
                    <p className="text-sm font-semibold text-foreground mb-1">Step 2 — Upload Photo</p>
                    <p className="text-xs text-muted-foreground">
                      Take a clear photo of the tree you planted
                    </p>
                  </div>

                  <input
                    id="tree-photo-input"
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handlePhotoSelected(file);
                      e.target.value = '';
                    }}
                  />
                  <label
                    htmlFor="tree-photo-input"
                    aria-disabled={(step as Step) === "uploading" || submitting}
                    className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-bold text-sm touch-manipulation active:scale-[0.98] inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer aria-disabled:opacity-60 aria-disabled:pointer-events-none"
                    onClick={(e) => {
                      if (!wasGranted('camera')) {
                        e.preventDefault();
                        void cameraGate.request();
                      }
                    }}
                  >
                    {(step as Step) === "uploading" ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Uploading…</>
                    ) : (
                      <><Upload className="w-4 h-4" /> Choose Tree Photo</>
                    )}
                  </label>
                  {stepError && <p className="text-xs text-destructive text-center">{stepError}</p>}
                </div>
              )}

              {/* Step done */}
              {step === "done" && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-primary/10 border border-primary/30 p-5 text-center">
                    <div className="inline-flex items-center gap-1 mb-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <p className="text-[10px] uppercase tracking-wider text-primary font-bold">Planting Deposit</p>
                    </div>
                    <p className="font-mono text-3xl font-bold text-primary tabular-nums">
                      +{awardedAmount.toFixed(0)} EcoPoints
                    </p>
                    <p className="text-[11px] text-foreground font-semibold mt-2">🌱 Tree registered as pending</p>
                  </div>
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-3 flex items-start gap-2">
                    <Clock className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">30-day check-in required</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        We'll remind you in 30 days to take a follow-up photo at the same location to unlock the remaining <strong className="text-foreground">+400 EcoPoints</strong>.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleCloseModal}
                    className="w-full h-11 rounded-2xl bg-muted/50 border border-border/50 text-foreground text-sm font-semibold touch-manipulation active:scale-[0.97]"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* My Forest modal */}
      {showForest && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <TreePine className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-sm font-bold text-foreground">My Forest</p>
                  <p className="text-[10px] text-muted-foreground">
                    {verifiedCount} verified · {pendingCount} pending
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowForest(false); setFollowupTarget(null); }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground touch-manipulation active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <Suspense fallback={<div className="h-[260px] bg-muted/30 animate-pulse" />}>
              <MyForestMap trees={trees} className="h-[260px] w-full" onSelect={(t) => setFollowupTarget(t)} />
            </Suspense>

            <div className="p-3 max-h-[40vh] overflow-y-auto space-y-2">
              {loading && <p className="text-xs text-muted-foreground text-center py-4">Loading forest…</p>}
              {!loading && trees.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4">No trees planted yet</p>
              )}
              {trees.map((t) => {
                const verified = t.status === "verified";
                const followupReady = t.status === "pending" && daysUntil(t.followup_due_at) === 0;
                return (
                  <div
                    key={t.id}
                    className={cn(
                      "rounded-xl border p-3 flex items-center gap-3",
                      verified
                        ? "bg-primary/5 border-primary/20"
                        : "bg-muted/20 border-border/50"
                    )}
                  >
                    <div className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                      verified ? "bg-primary/15" : "bg-amber-500/10"
                    )}>
                      <TreePine className={cn("w-4 h-4", verified ? "text-primary" : "text-amber-500")} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold text-foreground">{formatDate(t.planted_at)}</p>
                        {verified ? (
                          <span className="text-[9px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">VERIFIED</span>
                        ) : (
                          <span className="text-[9px] font-bold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-full">PENDING</span>
                        )}
                      </div>
                      <p className="font-mono text-[10px] text-muted-foreground tabular-nums truncate">
                        {Number(t.gps_lat).toFixed(4)}, {Number(t.gps_lng).toFixed(4)}
                      </p>
                      <p className="text-[10px] text-foreground font-semibold mt-0.5">
                        +{Number(t.ecoin_awarded).toFixed(0)} EcoPoints
                        {!verified && (
                          <span className="text-muted-foreground font-normal ml-1">
                            · {followupReady ? "follow-up ready" : `${daysUntil(t.followup_due_at)}d left`}
                          </span>
                        )}
                      </p>
                    </div>
                    {!verified && (
                      <label
                        htmlFor="tree-followup-input"
                        aria-disabled={submitting}
                        onClick={(e) => {
                          setFollowupTarget(t);
                          if (!wasGranted('camera')) {
                            e.preventDefault();
                            void cameraGate.request();
                          }
                        }}
                        className="px-2.5 h-8 rounded-lg bg-primary text-primary-foreground text-[10px] font-bold touch-manipulation active:scale-[0.97] disabled:opacity-60 cursor-pointer inline-flex items-center aria-disabled:opacity-60 aria-disabled:pointer-events-none"
                      >
                        Follow-up
                      </label>
                    )}
                  </div>
                );
              })}
              {error && <p className="text-xs text-destructive text-center pt-1">{error}</p>}
            </div>

            <input
              id="tree-followup-input"
              ref={followupInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFollowupPhoto(file);
                e.target.value = '';
              }}
            />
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
      <PermissionSheet
        kind="camera"
        open={cameraGate.isOpen}
        status={cameraGate.status}
        isAsking={cameraGate.isAsking}
        onAllow={cameraGate.allow}
        onSnooze={cameraGate.snooze}
        onDismiss={cameraGate.dismiss}
      />
    </>
  );
});
TreePlantingCard.displayName = "TreePlantingCard";
