import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Zap, Play, CreditCard } from "lucide-react";
import { useState, useEffect } from "react";
import { admobService } from "@/services/admobService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SpeedTierModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentRate: number;
}

export const SpeedTierModal = ({ open, onOpenChange, currentRate }: SpeedTierModalProps) => {
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const { toast } = useToast();

  // Countdown timer effect
  useEffect(() => {
    if (countdown <= 0) return;
    
    const timer = setTimeout(() => {
      setCountdown(prev => prev - 1);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [countdown]);

  // Grant reward when countdown finishes
  useEffect(() => {
    if (countdown === 0 && isWatchingAd) {
      grantBoost();
    }
  }, [countdown, isWatchingAd]);

  const grantBoost = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const boostExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 min boost

      await supabase.from('boosts').insert({
        user_id: user.id,
        type: 'ad_reward',
        value: 1.5,
        expires_at: boostExpiresAt,
      });

      await supabase.from('ad_support_history').insert({
        user_id: user.id,
        reward_amount_ecoin: 0.01,
        boost_created: true,
      });

      toast({
        title: "🚀 1.5x Boost Activated!",
        description: "Mining speed boosted for 30 minutes.",
      });
      
      setIsWatchingAd(false);
      onOpenChange(false);
    } catch (error) {
      console.error('Boost error:', error);
      setIsWatchingAd(false);
    }
  };

  const handleWatchAd = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to get a boost.",
          variant: "destructive",
        });
        return;
      }

      setIsWatchingAd(true);
      
      // Show the interstitial ad
      await admobService.showRewardedAd();
      
      // Start 5-second countdown after ad
      setCountdown(5);
      
    } catch (error) {
      console.error('Ad error:', error);
      toast({
        title: "Ad not available",
        description: "Please try again later.",
        variant: "destructive",
      });
      setIsWatchingAd(false);
    }
  };

  const handleSubscribe = () => {
    toast({
      title: "Coming Soon",
      description: "Premium subscriptions will be available soon!",
    });
  };

  return (
    <Dialog open={open} onOpenChange={(value) => {
      // Don't allow closing during countdown
      if (countdown > 0) return;
      onOpenChange(value);
    }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Boost Mining Speed
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {/* Countdown Display */}
          {countdown > 0 && (
            <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 text-center">
              <div className="text-4xl font-bold text-primary mb-2">{countdown}</div>
              <div className="text-sm text-muted-foreground">
                Please wait... Your boost is being activated
              </div>
            </div>
          )}

          {/* Watch Ad Option */}
          {countdown === 0 && (
            <button
              onClick={handleWatchAd}
              disabled={isWatchingAd}
              className="w-full p-4 rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-all text-left disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  {isWatchingAd ? (
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Play className="w-5 h-5 text-primary" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-foreground">
                    {isWatchingAd ? 'Playing Ad...' : 'Watch Ad'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {isWatchingAd ? 'Complete the ad to get your boost' : 'Free 1.5x boost for 30 min'}
                  </div>
                </div>
                <div className="text-primary font-bold">FREE</div>
              </div>
            </button>
          )}

          {/* Subscribe Option */}
          {countdown === 0 && (
            <button
              onClick={handleSubscribe}
              className="w-full p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-foreground">Subscribe</div>
                  <div className="text-xs text-muted-foreground">Permanent 2x-3x speed</div>
                </div>
                <div className="text-muted-foreground text-sm">From $9.99/mo</div>
              </div>
            </button>
          )}

          {countdown === 0 && (
            <p className="text-xs text-center text-muted-foreground pt-2">
              Watch ads anytime for free boosts
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
