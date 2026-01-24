import { memo, useState } from 'react';
import { Award, ChevronRight, Snowflake, AlertTriangle, RefreshCw, Clock, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { StreakDetailSheet } from './StreakDetailSheet';

// TikTok-style animated fire icon - more prominent
const TikTokFire = ({ active, size = 'md', className }: { active: boolean; size?: 'sm' | 'md' | 'lg'; className?: string }) => {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };
  
  return (
    <div className={cn("relative", sizeClasses[size], className)}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn(
          "w-full h-full transition-all duration-300",
          active ? "drop-shadow-[0_0_12px_rgba(251,146,60,0.9)]" : ""
        )}
      >
        {/* Outer flame */}
        <path
          d="M12 23C16.4183 23 20 19.4183 20 15C20 10.5 16 6 12 2C8 6 4 10.5 4 15C4 19.4183 7.58172 23 12 23Z"
          className={cn(
            "transition-all duration-300",
            active 
              ? "fill-orange-500" 
              : "fill-muted-foreground/20"
          )}
        />
        {/* Inner glow */}
        <path
          d="M12 20C14.7614 20 17 17.7614 17 15C17 12.5 14.5 9.5 12 6C9.5 9.5 7 12.5 7 15C7 17.7614 9.23858 20 12 20Z"
          className={cn(
            "transition-all duration-300",
            active 
              ? "fill-yellow-400" 
              : "fill-muted-foreground/10"
          )}
        />
        {/* Core */}
        <ellipse
          cx="12"
          cy="16"
          rx="2.5"
          ry="3"
          className={cn(
            "transition-all duration-300",
            active 
              ? "fill-yellow-200" 
              : "fill-muted-foreground/5"
          )}
        />
        {/* Top flame tip */}
        <path
          d="M12 2C12 2 9.5 6 9.5 9.5C9.5 11.5 10.5 13 12 13.5C13.5 13 14.5 11.5 14.5 9.5C14.5 6 12 2 12 2Z"
          className={cn(
            "transition-all duration-300",
            active 
              ? "fill-orange-400 animate-pulse" 
              : "fill-muted-foreground/30"
          )}
        />
      </svg>
      {/* Glow effect when active */}
      {active && (
        <div className="absolute inset-0 animate-ping opacity-20">
          <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
            <path
              d="M12 23C16.4183 23 20 19.4183 20 15C20 10.5 16 6 12 2C8 6 4 10.5 4 15C4 19.4183 7.58172 23 12 23Z"
              className="fill-orange-500/50"
            />
          </svg>
        </div>
      )}
    </div>
  );
};

// Milestone badges
const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365, 400, 500, 730];

export interface StreakCardData {
  miningStreak: number;
  miningStreakBest: number;
  impactStreak: number;
  impactStreakBest: number;
  streakStatus: 'full' | 'at_risk' | 'broken';
  freezesAvailable: number;
  nextMilestone: number;
  daysToNextMilestone: number;
  currentBoost: number;
  canRecover: boolean;
  recoveryExpiresIn?: number;
}

interface StreakCardV2Props {
  streakData: StreakCardData;
  graceFormatted?: string | null;
  streakBeforeBreak?: number;
  onRecover?: () => Promise<boolean | void>;
  onEarnFreeze?: () => Promise<boolean>;
  isLoading?: boolean;
  className?: string;
}

const getMilestoneInfo = (currentStreak: number) => {
  const next = MILESTONES.find(m => m > currentStreak) || currentStreak + 100;
  const prev = [...MILESTONES].reverse().find(m => m <= currentStreak) || 0;
  const progress = prev === 0 
    ? (currentStreak / next) * 100 
    : ((currentStreak - prev) / (next - prev)) * 100;
  const daysToNext = next - currentStreak;
  
  return { next, prev, progress: Math.min(100, progress), daysToNext };
};

const getBadgeForStreak = (streak: number) => {
  if (streak >= 730) return { emoji: '👑', label: 'Champion', color: 'text-yellow-500' };
  if (streak >= 500) return { emoji: '💫', label: 'Superstar', color: 'text-purple-500' };
  if (streak >= 365) return { emoji: '🏆', label: 'Legend', color: 'text-yellow-500' };
  if (streak >= 200) return { emoji: '💎', label: 'Diamond', color: 'text-cyan-500' };
  if (streak >= 100) return { emoji: '🥇', label: 'Gold', color: 'text-yellow-500' };
  if (streak >= 60) return { emoji: '🥈', label: 'Silver', color: 'text-gray-400' };
  if (streak >= 30) return { emoji: '🥉', label: 'Bronze', color: 'text-orange-500' };
  if (streak >= 14) return { emoji: '⭐', label: 'Rising', color: 'text-primary' };
  if (streak >= 7) return { emoji: '🌟', label: 'Starter', color: 'text-primary' };
  if (streak >= 3) return { emoji: '✨', label: 'Beginner', color: 'text-muted-foreground' };
  return null;
};

export const StreakCardV2 = memo(({
  streakData,
  graceFormatted,
  streakBeforeBreak = 0,
  onRecover,
  onEarnFreeze,
  isLoading = false,
  className,
}: StreakCardV2Props) => {
  const [showDetail, setShowDetail] = useState(false);
  
  const safeStreakData = streakData ?? {
    miningStreak: 0,
    miningStreakBest: 0,
    impactStreak: 0,
    impactStreakBest: 0,
    streakStatus: 'broken' as const,
    freezesAvailable: 0,
    nextMilestone: 3,
    daysToNextMilestone: 3,
    currentBoost: 0,
    canRecover: false,
  };
  
  const { miningStreak, streakStatus, freezesAvailable, nextMilestone, daysToNextMilestone, currentBoost, canRecover } = safeStreakData;
  const { progress } = getMilestoneInfo(miningStreak);
  const badge = getBadgeForStreak(miningStreak);
  
  const isFlameActive = streakStatus !== 'broken';
  const showRecoveryUI = streakStatus === 'broken' && canRecover && graceFormatted;
  
  const statusConfig = {
    full: {
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/20',
      message: 'Keep it going!',
    },
    at_risk: {
      color: 'text-orange-400',
      bgColor: 'bg-orange-400/10',
      borderColor: 'border-orange-400/30',
      message: 'Start mining to keep your streak!',
    },
    broken: {
      color: 'text-muted-foreground',
      bgColor: 'bg-muted/50',
      borderColor: 'border-border',
      message: canRecover ? 'Streak lost! Recover now.' : 'Start mining to begin a new streak',
    },
  };

  const config = statusConfig[streakStatus];

  return (
    <>
      <div
        onClick={() => setShowDetail(true)}
        className={cn(
          'w-full text-left cursor-pointer',
          'card-premium p-4',
          'transition-all duration-200',
          'hover:shadow-lg active:scale-[0.99]',
          showRecoveryUI && 'border-orange-500/40 bg-orange-500/5',
          className
        )}
      >
        <div className="flex items-start gap-4">
          {/* Flame Icon - More prominent */}
          <div className={cn(
            'relative flex-shrink-0',
            isFlameActive && 'animate-bounce-subtle'
          )}>
            <TikTokFire active={isFlameActive} size="lg" />
            {/* Streak number badge on flame */}
            <div className={cn(
              'absolute -bottom-1 -right-1 min-w-[20px] h-5 px-1',
              'rounded-full text-[10px] font-bold',
              'flex items-center justify-center',
              isFlameActive 
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' 
                : 'bg-muted text-muted-foreground'
            )}>
              {miningStreak}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Header row */}
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">Daily Streak</span>
                {badge && (
                  <span className={cn('text-xs px-2 py-0.5 rounded-full bg-primary/10', badge.color)}>
                    {badge.emoji} {badge.label}
                  </span>
                )}
                {freezesAvailable > 0 && (
                  <span className="text-xs text-cyan-500 flex items-center gap-0.5">
                    <Snowflake className="w-3 h-3" />
                    {freezesAvailable}
                  </span>
                )}
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>

            {/* Main value */}
            <div className="flex items-baseline gap-1 mb-2">
              <span className={cn('text-3xl font-bold tabular-nums', config.color)}>
                {miningStreak}
              </span>
              <span className="text-sm text-muted-foreground">days</span>
              {currentBoost > 0 && (
                <span className="text-xs text-primary font-medium ml-2 px-2 py-0.5 rounded-full bg-primary/10">
                  +{(currentBoost * 100).toFixed(0)}% boost
                </span>
              )}
            </div>

            {/* Progress to next milestone */}
            <div className="space-y-1.5">
              <Progress value={progress} className="h-1.5" />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{config.message}</span>
                <span className="flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  {daysToNextMilestone} to {nextMilestone}-day
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Recovery section - Prominent when available */}
        {showRecoveryUI && (
          <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-orange-500/20 to-yellow-500/10 border border-orange-500/30">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                <span className="text-sm font-medium text-orange-500">Streak Broken!</span>
              </div>
              <div className="flex items-center gap-1.5 text-orange-500">
                <Clock className="w-3.5 h-3.5" />
                <span className="text-sm font-mono font-bold">{graceFormatted}</span>
              </div>
            </div>
            
            {streakBeforeBreak > 0 && miningStreak > 0 && (
              <p className="text-xs text-muted-foreground mb-3">
                Your {miningStreak}-day streak can still be saved!
              </p>
            )}
            
            {onRecover && (
              <Button 
                size="sm" 
                className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-medium"
                onClick={(e) => {
                  e.stopPropagation();
                  onRecover();
                }}
                disabled={isLoading}
              >
                <RefreshCw className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")} />
                {isLoading ? 'Recovering...' : 'Watch Ad to Recover Streak'}
              </Button>
            )}
          </div>
        )}
        
        {/* Lost streak message when can't recover */}
        {streakStatus === 'broken' && !canRecover && miningStreak === 0 && (
          <div className="mt-3 p-2 rounded-lg bg-muted/50 border border-border">
            <p className="text-xs text-muted-foreground text-center">
              Start mining to begin a new streak!
            </p>
          </div>
        )}
      </div>

      {/* Detail Sheet */}
      <StreakDetailSheet
        open={showDetail}
        onOpenChange={setShowDetail}
        streakData={safeStreakData}
        onRecover={onRecover}
        onEarnFreeze={onEarnFreeze}
        isLoading={isLoading}
      />
      
      {/* Add subtle bounce animation */}
      <style>{`
        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
        }
        .animate-bounce-subtle {
          animation: bounce-subtle 2s ease-in-out infinite;
        }
      `}</style>
    </>
  );
});

StreakCardV2.displayName = 'StreakCardV2';
