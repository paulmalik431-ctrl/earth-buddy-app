import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Zap, Play, Loader2 } from "lucide-react";
import { admobService } from "@/services/admobService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

interface AdBoostButtonProps {
  onBoostActivated?: (multiplier: number, durationMinutes: number) => void;
  disabled?: boolean;
}

export const AdBoostButton = ({ onBoostActivated, disabled }: AdBoostButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [lastWatched, setLastWatched] = useState<Date | null>(null);
  const { toast } = useToast();

  // Check cooldown on mount
  useEffect(() => {
    checkCooldown();
  }, []);

  // Update cooldown timer
  useEffect(() => {
    if (cooldownRemaining <= 0) return;

    const interval = setInterval(() => {
      setCooldownRemaining((prev) => Math.max(0, prev - 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [cooldownRemaining]);

  const checkCooldown = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get last ad watch time
      const { data: history } = await supabase
        .from("ad_support_history")
        .select("watched_at")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false })
        .limit(1);

      if (history && history.length > 0) {
        const lastWatch = new Date(history[0].watched_at);
        setLastWatched(lastWatch);

        // Get cooldown from config (default 20 minutes)
        const { data: config } = await supabase
          .from("mining_configs")
          .select("rewarded_cooldown_minutes")
          .limit(1)
          .single();

        const cooldownMinutes = config?.rewarded_cooldown_minutes || 20;
        const cooldownMs = cooldownMinutes * 60 * 1000;
        const elapsed = Date.now() - lastWatch.getTime();
        const remaining = Math.max(0, cooldownMs - elapsed);

        setCooldownRemaining(remaining);
      }
    } catch (error) {
      console.error("Error checking cooldown:", error);
    }
  };

  const handleWatchAd = async () => {
    if (cooldownRemaining > 0 || isLoading || disabled) return;

    setIsLoading(true);
    try {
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

      // Get auth token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Please sign in",
          description: "Authentication required",
          variant: "destructive",
        });
        return;
      }

      // Call edge function to process reward
      const response = await fetch(
        "https://wihlzxhvqjjacictzzjb.supabase.co/functions/v1/process-ad-reward",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "watch_ad",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to process reward");
      }

      // Update cooldown
      const cooldownMs = (data.cooldown_remaining || 20) * 60 * 1000;
      setCooldownRemaining(cooldownMs);
      setLastWatched(new Date());

      // Notify parent
      if (onBoostActivated && data.boost) {
        onBoostActivated(data.boost.multiplier || 2, data.boost.duration_minutes || 10);
      }

      toast({
        title: "🚀 Boost Activated!",
        description: `${data.boost?.multiplier || 2}x mining speed for ${data.boost?.duration_minutes || 10} minutes`,
      });
    } catch (error: any) {
      console.error("Error watching ad:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to activate boost",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatCooldown = () => {
    const minutes = Math.floor(cooldownRemaining / 60000);
    const seconds = Math.floor((cooldownRemaining % 60000) / 1000);
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  };

  const isOnCooldown = cooldownRemaining > 0;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.2 }}
      >
        <Button
          onClick={handleWatchAd}
          disabled={isOnCooldown || isLoading || disabled}
          className={`relative overflow-hidden ${
            isOnCooldown
              ? "bg-muted text-muted-foreground"
              : "bg-gradient-to-r from-primary to-primary-bright hover:from-primary-bright hover:to-primary"
          }`}
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Loading Ad...
            </>
          ) : isOnCooldown ? (
            <>
              <Zap className="w-4 h-4 mr-2 opacity-50" />
              {formatCooldown()}
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Watch Ad for 2x Boost
            </>
          )}

          {/* Shimmer effect when available */}
          {!isOnCooldown && !isLoading && (
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              animate={{
                x: ["-100%", "100%"],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                repeatDelay: 3,
              }}
            />
          )}
        </Button>
      </motion.div>
    </AnimatePresence>
  );
};
