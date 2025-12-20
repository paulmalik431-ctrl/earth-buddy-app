import { memo, useState } from 'react';
import { Zap, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProgressRing } from './ProgressRing';
import { SessionTimer } from './SessionTimer';
import { RateBreakdownSheet } from './RateBreakdownSheet';

interface MiningHeroProps {
  /** Whether a session is currently active */
  isActive: boolean;
  /** Whether the session is paused/expired */
  isPaused?: boolean;
  /** Whether loading */
  isLoading?: boolean;
  /** Progress percentage 0-100 */
  progress: number;
  /** Time remaining in ms */
  timeRemaining: number;
  /** Mining rate per hour */
  rate: number;
  /** Amount earned this session */
  earned: number;
  /** Boost multiplier (1 = no boost) */
  boostMultiplier?: number;
  /** Callback when start/continue is tapped */
  onStart: () => void;
  /** Callback when boost is tapped */
  onBoost?: () => void;
  className?: string;
}

export const MiningHero = memo(({
  isActive,
  isPaused = false,
  isLoading = false,
  progress,
  timeRemaining,
  rate,
  earned,
  boostMultiplier = 1,
  onStart,
  onBoost,
  className,
}: MiningHeroProps) => {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const sessionExpired = isActive && timeRemaining <= 0;
  const showPausedState = isPaused || sessionExpired;

  // Make the ring tappable for starting/viewing stats
  const handleRingClick = () => {
    if (isLoading) return;
    
    if (!isActive || showPausedState) {
      onStart();
    } else {
      setShowBreakdown(true);
    }
  };

  return (
    <div className={cn('space-y-5', className)}>
      {/* Mining Ring Section with vignette */}
      <div className="relative flex flex-col items-center">
        {/* Subtle vignette behind ring */}
        <div className="absolute inset-0 mining-vignette pointer-events-none" />
        
        {/* Clickable Ring */}
        <button
          onClick={handleRingClick}
          disabled={isLoading}
          className={cn(
            'relative focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-full',
            'transition-transform duration-200',
            !isLoading && 'active:scale-[0.97] hover:scale-[1.01]',
            isLoading && 'cursor-wait'
          )}
        >
          <ProgressRing
            progress={isActive ? progress : 0}
            size={200}
            strokeWidth={6}
            isActive={isActive && !showPausedState}
            isPaused={showPausedState}
          >
            {/* Center content */}
            <div className="flex flex-col items-center justify-center text-center px-4">
              {isLoading ? (
                <div className="animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-muted mb-2" />
                  <div className="w-14 h-2.5 bg-muted rounded" />
                </div>
              ) : isActive && !showPausedState ? (
                <>
                  <Zap className="w-8 h-8 text-primary mb-1" strokeWidth={1.5} />
                  <span className="font-mono text-xl font-bold text-foreground">
                    {earned.toFixed(4)}
                  </span>
                  <span className="text-2xs text-muted-foreground uppercase tracking-wider mt-0.5">
                    ECOIN earned
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-10 h-10 text-primary mb-1 ml-1" strokeWidth={1.5} />
                  <span className="text-xs font-medium text-foreground">
                    {showPausedState ? 'Continue' : 'Start Mining'}
                  </span>
                  <span className="text-2xs text-muted-foreground mt-0.5">
                    Tap to begin
                  </span>
                </>
              )}
            </div>
          </ProgressRing>
        </button>

        {/* Status chip */}
        <div className={cn(
          'mt-4 px-4 py-1.5 rounded-full text-xs font-medium',
          'border',
          isActive && !showPausedState 
            ? 'bg-primary/10 text-primary border-primary/20' 
            : 'bg-muted/50 text-muted-foreground border-border/40'
        )}>
          {isActive && !showPausedState ? 'Mining Active' : 'Mining Ready'}
        </div>
      </div>

      {/* Timer - only show when active */}
      {isActive && !showPausedState && (
        <SessionTimer 
          timeRemaining={timeRemaining} 
          isActive={!showPausedState}
        />
      )}

      {/* Reminder message when paused */}
      {showPausedState && (
        <p className="text-center text-sm text-muted-foreground">
          Check in to keep earning today
        </p>
      )}

      {/* Rate breakdown link - only when active */}
      {isActive && !showPausedState && (
        <button
          onClick={() => setShowBreakdown(true)}
          className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
        >
          How your rate is calculated →
        </button>
      )}

      {/* Breakdown Sheet */}
      <RateBreakdownSheet
        open={showBreakdown}
        onOpenChange={setShowBreakdown}
        baseRate={0.01}
        trustCircleBoost={0}
        referralBoost={0}
        actionBoost={0}
        streakBoost={boostMultiplier > 1 ? boostMultiplier : 0}
        totalRate={rate * boostMultiplier}
      />
    </div>
  );
});

MiningHero.displayName = 'MiningHero';
