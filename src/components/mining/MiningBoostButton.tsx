import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Zap, Loader2 } from 'lucide-react';
import { admobService } from '@/services/admobService';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface MiningBoostButtonProps {
  isActive: boolean;
  boostMultiplier: number;
  onBoostSuccess?: () => void;
}

/**
 * Boost Rate Button
 * Shows rewarded ad for temporary mining rate boost
 */
export const MiningBoostButton = ({ 
  isActive, 
  boostMultiplier,
  onBoostSuccess 
}: MiningBoostButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleBoost = async () => {
    if (!isActive || boostMultiplier > 1) return;
    
    setIsLoading(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to boost your rate.",
          variant: "destructive",
        });
        return;
      }

      // Show rewarded ad
      const result = await admobService.showRewardedAd();
      
      if (result) {
        // Apply boost: +20% for 30 minutes
        const boostDurationMs = 30 * 60 * 1000;
        const expiresAt = new Date(Date.now() + boostDurationMs);

        await supabase.from('boosts').insert({
          user_id: user.id,
          type: 'ad_reward',
          value: 1.2, // 20% boost
          expires_at: expiresAt.toISOString(),
        });

        // Log the ad view
        await supabase.from('ad_support_history').insert({
          user_id: user.id,
          reward_amount_ecoin: 0,
          boost_created: true,
        });

        toast({
          title: "Boost Activated!",
          description: "+20% rate for 30 minutes",
        });

        onBoostSuccess?.();
      } else {
        toast({
          title: "Ad unavailable",
          description: "Please try again later.",
        });
      }
    } catch (error) {
      console.error('[MiningBoost] Error:', error);
      toast({
        title: "Boost failed",
        description: "Something went wrong. Try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Don't show if already boosted
  if (boostMultiplier > 1) {
    return null;
  }

  // Don't show if session not active
  if (!isActive) {
    return null;
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleBoost}
      disabled={isLoading}
      className="bg-primary/5 border-primary/20 hover:bg-primary/10"
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <Zap className="w-4 h-4 mr-2 text-yellow-500" />
      )}
      Boost Rate
    </Button>
  );
};
