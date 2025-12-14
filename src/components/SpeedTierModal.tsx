import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Zap, Play, CreditCard } from "lucide-react";
import { useState } from "react";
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
  const { toast } = useToast();

  const handleWatchAd = async () => {
    setIsWatchingAd(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to get a boost.",
          variant: "destructive",
        });
        setIsWatchingAd(false);
        return;
      }

      // Show rewarded ad - user must complete it to get reward
      const result = await admobService.showRewardedAd();
      
      if (!result) {
        // User cancelled or closed the ad early
        toast({
          title: "Ad not completed",
          description: "Watch the full ad to earn your boost.",
          variant: "destructive",
        });
        setIsWatchingAd(false);
        return;
      }

      // Ad completed successfully - grant the boost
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
      onOpenChange(false);
    } catch (error) {
      console.error('Ad error:', error);
      toast({
        title: "Ad not available",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Boost Mining Speed
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {/* Watch Ad Option */}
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

          {/* Subscribe Option */}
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

          <p className="text-xs text-center text-muted-foreground pt-2">
            Watch ads anytime for free boosts
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
