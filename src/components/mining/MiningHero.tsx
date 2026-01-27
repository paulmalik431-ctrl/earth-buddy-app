import { memo, useState } from 'react';
import { Zap, Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProgressRing } from './ProgressRing';
import { SessionTimer } from './SessionTimer';
import { RateBreakdownSheet } from './RateBreakdownSheet';
import { SessionIndicator } from './SessionIndicator';

interface MiningHeroProps {
  /** Whether a session is currently active */
  isActive: boolean;
  /** Whether the session is paused/expired */
  isPaused?: boolean;
  /** Whether waiting for user to start session 2 */
  isSessionPaused?: boolean;
  /** Current session number (1 or 2) */
  sessionNumber?: 1 | 2;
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
  isSessionPaused = false,
  sessionNumber = 1,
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
  const showPausedState = isPaused || sessionExpired || isSessionPaused;

  // Determine button label
  const getButtonLabel = () => {
    if (isSessionPaused) return 'Continue Mining';
    if (showPausedState) return 'Continue';
    return 'Start Mining';
  };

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
    <div className={cn('space-y-2', className)}>
      {/* Session Indicator - show which session we're on */}
      <div className="flex justify-center mb-2">
        <SessionIndicator 
          sessionNumber={sessionNumber} 
          isActive={isActive && !showPausedState}
        />
      </div>

      {/* Mining Ring Section */}
      <div className="relative flex flex-col items-center">
        {/* Clickable Ring */}
        <button
          onClick={handleRingClick}
          disabled={isLoading}
          className={cn(
            'relative focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-full',
            'transition-transform duration-150',
            !isLoading && 'active:scale-[0.98]',
            isLoading && 'cursor-wait',
            'touch-manipulation'
          )}
        >
          <ProgressRing
            progress={isActive ? progress : 0}
            size={160}
            strokeWidth={4}
            isActive={isActive && !showPausedState}
            isPaused={showPausedState}
          >
            {/* Center content */}
            <div className="flex flex-col items-center justify-center text-center px-3">
              {isLoading ? (
                <div className="animate-pulse">
                  <div className="w-6 h-6 rounded-full bg-muted mb-1" />
                  <div className="w-10 h-2 bg-muted rounded" />
                </div>
              ) : isActive && !showPausedState ? (
                <>
                  {/* Rounded outline icon - 24px, 2px stroke with glow */}
                  <Zap className="w-6 h-6 text-primary mb-0.5 icon-glow" strokeWidth={2} />
                  {/* 6 decimal places for granular display */}
                  <span className="font-mono text-base font-bold text-foreground">
                    {earned.toFixed(6)}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wide">
                    ECOIN
                  </span>
                </>
              ) : isSessionPaused ? (
                <>
                  {/* Pause icon for session paused state */}
                  <Pause className="w-8 h-8 text-primary mb-0.5" strokeWidth={2} />
                  <span className="text-xs font-medium text-foreground">
                    Continue
                  </span>
                </>
              ) : (
                <>
                  {/* Rounded outline icon - 24px, 2px stroke */}
                  <Play className="w-8 h-8 text-primary mb-0.5 ml-0.5" strokeWidth={2} />
                  <span className="text-xs font-medium text-foreground">
                    {getButtonLabel()}
                  </span>
                </>
              )}
            </div>
          </ProgressRing>
        </button>

        {/* Status chip - compact */}
        <div className={cn(
          'mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium',
          'border',
          isActive && !showPausedState 
            ? 'bg-primary/10 text-primary border-primary/20' 
            : isSessionPaused
            ? 'bg-warning/10 text-warning border-warning/20'
            : 'bg-muted/30 text-muted-foreground border-border/40'
        )}>
          {isActive && !showPausedState ? 'Mining' : isSessionPaused ? 'Paused' : 'Ready'}
        </div>
      </div>

      {/* Timer - compact, only show when active */}
      {isActive && !showPausedState && (
        <SessionTimer 
          timeRemaining={timeRemaining} 
          isActive={!showPausedState}
          className="py-0.5"
        />
      )}

      {/* Reminder message when paused */}
      {isSessionPaused && (
        <p className="text-center text-xs text-warning">
          Session 1 complete! Tap to start Session 2
        </p>
      )}
      
      {showPausedState && !isSessionPaused && (
        <p className="text-center text-[10px] text-muted-foreground">
          Check in to keep earning
        </p>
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
