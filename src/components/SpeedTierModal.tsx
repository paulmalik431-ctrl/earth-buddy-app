import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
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
    console.log('[SpeedTierModal] Watch Ad button clicked!');
    
    toast({
      title: "🔍 Debug: Button Clicked",
      description: "handleWatchAd started executing",
    });
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      console.log('[SpeedTierModal] User check:', !!user);
      
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to support climate action.",
          variant: "destructive",
        });
        return;
      }

      setIsWatchingAd(true);
      
      // Debug bridge status first
      await admobService.debugBridgeStatus();
      
      // Check if ad bridge is available
      const isAvailable = await admobService.isAvailable();
      console.log('[SpeedTierModal] Ad bridge available:', isAvailable);
      
      toast({
        title: isAvailable ? "📺 Requesting Ad..." : "⚠️ Ad Bridge Not Found",
        description: isAvailable 
          ? "Attempting to show interstitial ad" 
          : "Median bridge not detected. Are you in the native app?",
      });
      
      // Show the interstitial ad
      await admobService.showInterstitialAd();
      
      // Log the ad support
      await supabase.from('ad_support_history').insert({
        user_id: user.id,
        reward_amount_ecoin: 0,
        boost_created: false,
      });

      toast({
        title: "Thank You for Your Climate Action! 🌍",
        description: "Your support helps fund decarbonization projects worldwide.",
      });
      
      setIsWatchingAd(false);
      onOpenChange(false);
    } catch (error) {
      console.error('[SpeedTierModal] Ad error:', error);
      toast({
        title: "Ad Error",
        description: String(error),
        variant: "destructive",
      });
      setIsWatchingAd(false);
      onOpenChange(false);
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
            Support Climate Action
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
                  {isWatchingAd ? 'Thank you for supporting!' : 'Support climate projects'}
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
                <div className="text-xs text-muted-foreground">Premium features coming soon</div>
              </div>
              <div className="text-muted-foreground text-sm">From $9.99/mo</div>
            </div>
          </button>

          <p className="text-xs text-center text-muted-foreground pt-2">
            Watch ads to support climate action
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
