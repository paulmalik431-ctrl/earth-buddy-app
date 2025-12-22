import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, Play, Loader2, AlertTriangle } from "lucide-react";
import { admobService } from "@/services/admobService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface StreakRestoreButtonProps {
  streakStatus: "full" | "at_risk" | "broken";
  currentStreak: number;
  onRestore?: () => void;
}

export const StreakRestoreButton = ({
  streakStatus,
  currentStreak,
  onRestore,
}: StreakRestoreButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const { toast } = useToast();

  // Only show for at-risk or broken streaks
  if (streakStatus === "full") return null;

  const handleRestore = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to restore your streak",
          variant: "destructive",
        });
        return;
      }

      // Show rewarded ad
      const reward = await admobService.showRewardedAd();
      if (!reward) {
        toast({
          title: "Ad not available",
          description: "Please try again in a moment",
          variant: "destructive",
        });
        return;
      }

      // Update streak status after watching ad
      const { error: updateError } = await supabase
        .from("user_streaks")
        .update({
          streak_status: "full",
          last_activity_at: new Date().toISOString(),
          last_ad_watched_at: new Date().toISOString(),
          total_restorations: supabase.rpc ? undefined : 1, // Will be incremented by trigger if exists
        })
        .eq("user_id", user.id);

      if (updateError) {
        throw updateError;
      }

      // Increment restoration count
      await supabase.rpc("check_streak_decay"); // This will normalize the streak

      // Log the restoration
      await supabase.from("ad_support_history").insert({
        user_id: user.id,
        reward_amount_ecoin: 0,
        boost_created: false,
        project_id: "streak_restore",
      });

      toast({
        title: "🔥 Streak Restored!",
        description: `Your ${currentStreak}-day streak has been saved!`,
      });

      setShowConfirmDialog(false);
      onRestore?.();
    } catch (error: any) {
      console.error("Error restoring streak:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to restore streak",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getButtonConfig = () => {
    if (streakStatus === "at_risk") {
      return {
        variant: "outline" as const,
        className: "border-orange-500/50 text-orange-500 hover:bg-orange-500/10",
        icon: <AlertTriangle className="w-4 h-4 mr-2" />,
        text: "Save Streak",
        description: "Your streak is at risk! Watch an ad to restore it before it's lost.",
      };
    }
    return {
      variant: "destructive" as const,
      className: "",
      icon: <RefreshCw className="w-4 h-4 mr-2" />,
      text: "Restore Streak",
      description: "Your streak was broken. Watch an ad to restore it and continue mining.",
    };
  };

  const config = getButtonConfig();

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
        >
          <Button
            variant={config.variant}
            size="sm"
            onClick={() => setShowConfirmDialog(true)}
            className={config.className}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              config.icon
            )}
            {config.text}
          </Button>
        </motion.div>
      </AnimatePresence>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
              {streakStatus === "at_risk" ? (
                <AlertTriangle className="w-5 h-5 text-orange-500" />
              ) : (
                <RefreshCw className="w-5 h-5 text-red-500" />
              )}
              {streakStatus === "at_risk" ? "Streak At Risk!" : "Restore Your Streak"}
            </DialogTitle>
            <DialogDescription>{config.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-primary mb-1">
                {currentStreak} Days
              </div>
              <div className="text-sm text-muted-foreground">
                Current Streak
              </div>
            </div>

            <div className="text-sm text-muted-foreground text-center">
              Watch a short ad to restore your streak and keep mining at full speed.
            </div>

            <Button
              onClick={handleRestore}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-primary to-primary-bright hover:from-primary-bright hover:to-primary"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Loading Ad...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Watch Ad & Restore
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
