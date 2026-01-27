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
        className={`w-full h-9 ${className}`}
        variant="outline"
        size="sm"
      >
        <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
        Loading...
      </Button>
    );
  }

  if (hasSupportedToday) {
    return (
      <Button 
        disabled 
        className={`w-full h-12 rounded-xl bg-card border-border ${className}`}
        variant="outline"
        size="lg"
      >
        <CheckCircle className="w-4 h-4 mr-2 text-primary" />
        <span className="text-muted-foreground text-sm">
          Supported today
        </span>
        <span className="ml-auto flex items-center text-xs text-muted-foreground">
          <Clock className="w-3.5 h-3.5 mr-1" />
          {formatTimeUntilMidnight(secondsUntilMidnight)}
        </span>
      </Button>
    );
  }

  return (
    <Button 
      onClick={handleClick}
      disabled={isCheckinLoading}
      className={`w-full h-12 rounded-xl btn-gradient touch-manipulation ${className}`}
      size="lg"
    >
      {isCheckinLoading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          <span className="text-sm">Supporting...</span>
        </>
      ) : (
        <>
          <Heart className="w-4 h-4 mr-2" />
          <span className="text-sm font-semibold">Support Climate Action</span>
        </>
      )}
    </Button>
  );
});

SupportButton.displayName = 'SupportButton';
