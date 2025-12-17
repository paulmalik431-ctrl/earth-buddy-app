import { memo, useState } from 'react';
import { Zap, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ProgressRing } from './ProgressRing';
import { SessionTimer } from './SessionTimer';
import { StatCardsRow } from './StatCardsRow';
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

  // Calculate next check-in (24h from now when session ends)
  const nextCheckIn = isActive && !showPausedState
    ? new Date(Date.now() + timeRemaining)
    : null;

  return (
    <div className={cn('space-y-6', className)}>
      {/* Hero Ring */}
      <div className="flex flex-col items-center">
        <ProgressRing
          progress={isActive ? progress : 0}
          size={220}
          strokeWidth={8}
          isActive={isActive && !showPausedState}
          isPaused={showPausedState}
        >
          {/* Center content */}
          <div className="flex flex-col items-center justify-center text-center px-4">
            {isLoading ? (
              <div className="animate-pulse">
                <div className="w-10 h-10 rounded-full bg-muted mb-2" />
                <div className="w-16 h-3 bg-muted rounded" />
              </div>
            ) : isActive && !showPausedState ? (
              <>
                <Zap className="w-10 h-10 text-primary mb-1" strokeWidth={1.5} />
              </>
            ) : showPausedState ? (
              <>
                <Play className="w-10 h-10 text-muted-foreground mb-1" strokeWidth={1.5} />
                <span className="text-2xs text-muted-foreground uppercase tracking-wider">
                  Tap to Continue
                </span>
              </>
            ) : (
              <>
                <Play className="w-10 h-10 text-primary mb-1" strokeWidth={1.5} />
                <span className="text-2xs text-muted-foreground uppercase tracking-wider">
                  Start Session
                </span>
              </>
            )}
          </div>
        </ProgressRing>

        {/* Status chip */}
        <div className={cn(
          'mt-4 px-3 py-1 rounded-full text-xs font-medium',
          isActive && !showPausedState 
            ? 'bg-primary/10 text-primary' 
            : 'bg-muted text-muted-foreground'
        )}>
          {isActive && !showPausedState ? 'Earning Active' : 'Session Paused'}
        </div>
      </div>

      {/* Timer - only show when active */}
      {isActive && !showPausedState && (
        <SessionTimer 
          timeRemaining={timeRemaining} 
          isActive={!showPausedState}
        />
      )}

      {/* Stat Cards */}
      {isActive && (
        <StatCardsRow
          rate={rate * boostMultiplier}
          earned={earned}
          nextCheckIn={nextCheckIn}
        />
      )}

      {/* Actions */}
      <div className="space-y-3">
        {/* When session is active */}
        {isActive && !showPausedState && (
          <div className="flex gap-2">
            {onBoost && (
              <Button
                variant="outline"
                className="flex-1"
                onClick={onBoost}
              >
                <Zap className="w-4 h-4 mr-1" />
                Boost Rate
              </Button>
            )}
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => setShowBreakdown(true)}
            >
              View Breakdown
            </Button>
          </div>
        )}

        {/* When session is paused/expired */}
        {(showPausedState || !isActive) && (
          <div className="text-center space-y-3">
            <Button
              size="lg"
              className="w-full"
              onClick={onStart}
              loading={isLoading}
            >
              {showPausedState ? 'Tap to Continue Earning' : 'Start Session'}
            </Button>
            <p className="text-xs text-muted-foreground">
              Check in once per day to keep earning
            </p>
          </div>
        )}

        {/* Rate breakdown link */}
        {isActive && !showPausedState && (
          <button
            onClick={() => setShowBreakdown(true)}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            How your rate is calculated →
          </button>
        )}
      </div>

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
