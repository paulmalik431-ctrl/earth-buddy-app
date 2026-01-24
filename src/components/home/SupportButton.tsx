/**
 * SupportButton - Single consolidated button for climate action support
 * 
 * Rules:
 * - Only one support per user per day
 * - Always shows interstitial ad before recording support
 * - Shows countdown to next day when already supported
 * - Exists ONLY ONCE in the entire app (on Home screen)
 */

import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { Heart, Clock, CheckCircle, Loader2 } from 'lucide-react';
import { useDailySupport } from '@/hooks/useDailySupport';
import { toast } from 'sonner';

interface SupportButtonProps {
  className?: string;
}

function formatTimeUntilMidnight(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

export const SupportButton = memo(({ className = '' }: SupportButtonProps) => {
  const { 
    hasSupportedToday, 
    isLoading, 
    isCheckinLoading, 
    secondsUntilMidnight,
    support 
  } = useDailySupport();

  const handleClick = async () => {
    if (hasSupportedToday || isCheckinLoading) return;
    
    const success = await support();
    
    if (success) {
      toast.success('🌍 Thank you for supporting climate action!', {
        duration: 3000,
      });
    }
  };

  if (isLoading) {
    return (
      <Button 
        disabled 
        className={`w-full h-10 ${className}`}
        variant="outline"
      >
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        Loading...
      </Button>
    );
  }

  if (hasSupportedToday) {
    return (
      <Button 
        disabled 
        className={`w-full h-10 bg-muted/50 border-border/50 ${className}`}
        variant="outline"
      >
        <CheckCircle className="w-4 h-4 mr-2 text-primary" />
        <span className="text-muted-foreground text-sm">
          Supported today
        </span>
        <span className="ml-2 flex items-center text-xs text-muted-foreground">
          <Clock className="w-3 h-3 mr-1" />
          {formatTimeUntilMidnight(secondsUntilMidnight)}
        </span>
      </Button>
    );
  }

  return (
    <Button 
      onClick={handleClick}
      disabled={isCheckinLoading}
      className={`w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground ${className}`}
    >
      {isCheckinLoading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Supporting...
        </>
      ) : (
        <>
          <Heart className="w-4 h-4 mr-2" />
          Support Climate Action
        </>
      )}
    </Button>
  );
});

SupportButton.displayName = 'SupportButton';
