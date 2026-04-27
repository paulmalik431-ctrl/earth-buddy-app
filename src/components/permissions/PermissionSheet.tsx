/**
 * PermissionSheet — bottom-sheet modal that explains WHY a permission is needed
 * before the OS-level prompt fires. Three flavors: location, camera, notifications.
 */
import { useEffect } from "react";
import { MapPin, Camera, Bell, Loader2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { openDeviceSettings, type PermissionKind } from "@/hooks/usePermissionGate";

interface SheetCopy {
  Icon: LucideIcon;
  title: string;
  body: string;
  primary: string;
  secondary: string;
}

const COPY: Record<PermissionKind, SheetCopy> = {
  location: {
    Icon: MapPin,
    title: "Allow Location Access",
    body:
      "Eco App uses your location to verify green actions like walking and public transport journeys. Your location is never shared publicly.",
    primary: "Continue",
    secondary: "",
  },
  camera: {
    Icon: Camera,
    title: "Allow Camera & Photos",
    body:
      "We need camera access to verify your tree planting. Your photos are only used for verification and are stored securely.",
    primary: "Continue",
    secondary: "",
  },
  notifications: {
    Icon: Bell,
    title: "Stay on your streak",
    body:
      "Get reminded when your mining session is ready and when your trees are verified.",
    primary: "Continue",
    secondary: "",
  },
};

const DENIED_COPY: Record<PermissionKind, string> = {
  location:
    "Location access is needed to verify your green actions and earn ECOIN. You can enable it anytime in your phone settings.",
  camera:
    "Camera access is needed to verify your tree planting. You can enable it anytime in your phone settings.",
  notifications:
    "Enable notifications in your phone settings so you don't miss your mining session.",
};

interface PermissionSheetProps {
  kind: PermissionKind;
  open: boolean;
  /** Outcome after the OS prompt — "denied" switches the sheet to the recovery view. */
  status: "idle" | "granted" | "denied" | "snoozed";
  isAsking: boolean;
  onAllow: () => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export const PermissionSheet = ({
  kind,
  open,
  status,
  isAsking,
  onAllow,
  onSnooze,
  onDismiss,
}: PermissionSheetProps) => {
  // Lock body scroll while the sheet is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  const { Icon, title, body, primary } = COPY[kind];
  const showDenied = status === "denied";

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Overlay — only dismissible when showing the denied/recovery view */}
      {showDenied ? (
        <button
          type="button"
          aria-label="Close"
          onClick={onDismiss}
          className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
        />
      ) : (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />
      )}
      {/* Sheet */}
      <div
        className={cn(
          "relative w-full max-w-md mx-auto",
          "rounded-t-[28px] sm:rounded-[28px] overflow-hidden",
          "animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300",
        )}
        style={{ background: "#111111", border: "1px solid #222222" }}
      >
        {/* Drag handle (mobile) */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        <div className="px-6 pt-4 pb-7 text-center">
          <div
            className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-5"
            style={{ background: "rgba(0, 204, 68, 0.12)" }}
          >
            <Icon className="w-12 h-12" style={{ color: "#00cc44" }} strokeWidth={1.8} size={48} />
          </div>

          <h2 className="text-[20px] font-bold text-white tracking-tight">
            {showDenied ? "Permission needed" : title}
          </h2>
          <p className="mt-3 text-[14px] text-white/60 leading-relaxed max-w-[320px] mx-auto">
            {showDenied ? DENIED_COPY[kind] : body}
          </p>

          <div className="mt-7 space-y-3">
            {showDenied ? (
              <>
                <button
                  type="button"
                  onClick={openDeviceSettings}
                  className="w-full rounded-full h-14 text-[15px] font-bold touch-manipulation active:scale-[0.97] transition-transform"
                  style={{ background: "#00cc44", color: "#000000" }}
                >
                  Open Settings
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="w-full text-center text-[13px] text-white/50 hover:text-white py-2 transition-colors"
                >
                  Close
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onAllow}
                  disabled={isAsking}
                  className="w-full rounded-full h-14 text-[15px] font-bold touch-manipulation active:scale-[0.97] transition-transform inline-flex items-center justify-center gap-2 disabled:opacity-70"
                  style={{ background: "#00cc44", color: "#000000" }}
                >
                  {isAsking ? <Loader2 className="w-5 h-5 animate-spin" /> : primary}
                </button>
                <button
                  type="button"
                  onClick={onSnooze}
                  disabled={isAsking}
                  className="w-full text-center text-[13px] text-white/50 hover:text-white py-2 transition-colors"
                >
                  {secondary}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
