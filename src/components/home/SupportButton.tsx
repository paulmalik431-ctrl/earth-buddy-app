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
        <Loader2 className="w-4 h-4 mr-2 animate-spin" strokeWidth={2} />
        Loading...
      </Button>
    );
  }

  if (hasSupportedToday) {
    return (
      <Button 
        disabled 
        className={`w-full h-12 rounded-[14px] bg-card border-border ${className}`}
        variant="outline"
        size="lg"
      >
        {/* 24px, 2px stroke icons */}
        <CheckCircle className="w-5 h-5 mr-2 text-primary" strokeWidth={2} />
        <span className="text-muted-foreground text-sm">
          Supported today
        </span>
        <span className="ml-auto flex items-center text-xs text-muted-foreground">
          <Clock className="w-4 h-4 mr-1" strokeWidth={2} />
          {formatTimeUntilMidnight(secondsUntilMidnight)}
        </span>
      </Button>
    );
  }

  return (
    <Button 
      onClick={handleClick}
      disabled={isCheckinLoading}
      className={`w-full h-14 rounded-[14px] btn-gradient touch-manipulation ${className}`}
      size="lg"
    >
      {isCheckinLoading ? (
        <>
          <Loader2 className="w-5 h-5 mr-2 animate-spin" strokeWidth={2} />
          <span className="text-sm">Supporting...</span>
        </>
      ) : (
        <>
          {/* 24px, 2px stroke icon */}
          <Heart className="w-5 h-5 mr-2" strokeWidth={2} />
          <span className="text-sm font-semibold">Support Climate Action</span>
        </>
      )}
    </Button>
  );
});

SupportButton.displayName = 'SupportButton';
